<div align="center">

<img src="public/icons/cove.svg" width="76" height="76" alt="Cove — calm, local-first new tab" />

# Cove

### Your calm corner of the web.

A local-first new tab for Chrome, Brave, Arc, Edge, Firefox, and Zen.  
Curated reading, an offline article reader, a tab workspace, a Pomodoro timer, and procedural focus audio — without an account or a Cove server. Optional AI is off by default, and a separate installable offline companion (Cove Everywhere) covers reading, capture, and notes.

[![CI](https://github.com/DevAnimecx/cove/actions/workflows/ci-release.yml/badge.svg)](https://github.com/DevAnimecx/cove/actions/workflows/ci-release.yml)
[![Release](https://img.shields.io/github/v/release/DevAnimecx/cove?style=flat-square&label=release&color=5b8def)](https://github.com/DevAnimecx/cove/releases/latest)
[![License](https://img.shields.io/github/license/DevAnimecx/cove?style=flat-square&color=0f766e)](LICENSE)
[![Runtime](https://img.shields.io/badge/runtime-139.3%20KB%20initial%20path-7c3aed?style=flat-square)](docs/performance.md)
[![Manifest V3](https://img.shields.io/badge/manifest-v3-1d4ed8?style=flat-square)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Telemetry](https://img.shields.io/badge/telemetry-none-0f766e?style=flat-square)](docs/privacy.md)

[**Install**](https://github.com/DevAnimecx/cove/releases/latest) · [**Documentation**](docs/README.md) · [**Screenshots**](#screenshots) · [**Privacy**](docs/privacy.md) · [**Security**](SECURITY.md) · [**Changelog**](CHANGELOG.md)

</div>

<img src="assets/screenshots/newtab-dark.png" alt="Cove new tab in Midnight Dark: clock, search, weather, focus timer, notes, reading list, and tab health in a calm Bento grid" width="100%" />

<div align="center">

<sub>**Cove v0.1.3** is the last tagged release · Apache-2.0 · pre-1.0, usable today · unreleased Horizon M0–M8 on `main` · manual install while store packaging is on the roadmap</sub>

</div>

---

## What is Cove?

**Cove is a free, open-source browser new tab that combines a quiet workspace, a local-first RSS newsroom, an offline article reader, and focus tools in one Manifest V3 extension.** It is built with Svelte 5 and TypeScript, stores its data in your browser profile, and does not require an account, a subscription, or a Cove sync service. Optional AI (**Cove Mind**) is off by default and only ever contacts an endpoint you configure; a separate installable offline PWA companion (**Cove Everywhere**) covers reading, capture, and notes without extension APIs or network calls.

Most start pages are built to keep you there. Cove is built to get you where you were going: a clock, search, the handful of links you actually use, a small reading room, and a focus timer. Discover aggregates 11 curated RSS/Atom sources plus 3 keyless public APIs, ranks stories with an on-device model, and caches up to 120 full articles for offline reading. Quick Capture, Sidekick, Focus Review, Library, reader typography, and a Welcome tour round out the workspace; your first run explains the network defaults with per-feature switches.

Cove is not a cloud RSS service, does not bypass paywalls, and does not claim to be the smallest extension ever shipped. It is a deliberately constrained local tool with a documented network ledger and split code budgets: 140 KB for the initial new tab, 45 KB per lazy surface, 45 KB for the Everywhere entry, 10 KB for the background worker, and 320 KB total runtime including Everywhere.

> **Quick answer:** Cove is a calm, local-first new tab extension for Chromium and Firefox that replaces the default start page with a workspace, reader, and focus sanctuary. No account. No analytics. No Cove server. Apache-2.0.

---

## At a glance

| | |
| :--- | :--- |
| **Product** | Browser new tab / workspace / RSS reader / focus timer |
| **Status** | `v0.1.3` tagged, pre-1.0 — Horizon M0–M8 (split budgets, Stillwater, Rooms, Layout 2.0, Worlds, Studio Gallery, workspace-aware tabs & sessions, Quick Capture, Sidekick, Focus Review, Library, optional Cove Mind, onboarding, and the separate Cove Everywhere PWA) is on `main`, unreleased |
| **Browsers** | Chrome, Brave, Arc, Edge · Firefox 140+, Zen |
| **Runtime** | **139.3 KB** initial path / **30.0 KB** largest lazy surface / **41.6 KB** Everywhere entry / **1.7 KB** background / **289.2 KB** total runtime including Everywhere, gzipped JS + CSS on the current `main` build; limits 140 KB initial, 45 KB per surface, 45 KB Everywhere entry, 10 KB background, 320 KB total |
| **Data** | `chrome.storage.local` + IndexedDB; JSON export and import (backup schema v8, settings schema v11; includes Rooms, Layout 2.0, Worlds, reader preferences, Focus notes, and Read Later tags) |
| **Privacy** | No account, no analytics, no Cove server; complete [network ledger](docs/privacy.md#network-ledger). Optional Cove Mind is off by default; Everywhere makes no network calls |
| **License** | [Apache-2.0](LICENSE) — free to use, inspect, modify, and self-build |
| **Install** | [GitHub Releases](https://github.com/DevAnimecx/cove/releases/latest) — not on a store yet |

---

## Why Cove exists

Browser start pages tend to make the same trade: your first three seconds become inventory, or basic widgets become a subscription, or a reading app becomes an unread-count inbox in another tab.

Cove takes a different position:

- **One surface, local state.** The workspace, reading queue, tab sessions, and focus state share one local store. No account sprawl, no sync service, no dashboard analytics.
- **Reading is first-class, not a feed counter.** Discover shows a finite set of published sources, extracts article prose locally, and keeps cached articles readable offline.
- **Focus tools belong in the start page.** Pomodoro, a site blocker, Focus Review, six procedural sound textures (including Deep Brown Noise), and four Focus Sound modes are included — with no audio files and no subscription.
- **Small is a feature, not a slogan.** The runtime code is measured on every build with split budgets. Heavy surfaces such as Settings Studio, Discover, the reader, Library, Cove Mind, and the other overlays lazy-load on demand; if a change exceeds the initial, per-surface, Everywhere-entry, background, or total budget, CI fails.

---

## Screenshots

| The new tab — Midnight Dark | Cove Discover — a two-pane newsroom |
| :---: | :---: |
| [![Cove new tab dark theme](assets/screenshots/newtab-dark.png)](assets/screenshots/newtab-dark.png) | [![Cove Discover feed with topics and story cards](assets/screenshots/discover.png)](assets/screenshots/discover.png) |
| **Focus Sanctuary** | **Sound Sanctuary** |
| [![Cove focus stage with Pomodoro, intention, and blocker](assets/screenshots/focus.png)](assets/screenshots/focus.png) | [![Cove procedural sound mixer](assets/screenshots/sound-sanctuary.png)](assets/screenshots/sound-sanctuary.png) |
| **Settings Studio** | **Alabaster Light** |
| [![Cove twelve-section settings studio](assets/screenshots/settings-studio.png)](assets/screenshots/settings-studio.png) | [![Cove light theme new tab](assets/screenshots/newtab-light.png)](assets/screenshots/newtab-light.png) |

---

## What is in the current build

`v0.1.3` is the latest tagged release. `main` also carries unreleased **Horizon M0–M8** work: split budgets, Stillwater, Rooms, Layout 2.0, Worlds, Studio Gallery, workspace-aware tabs and sessions, Quick Capture, Sidekick, Focus Review, Library and reader typography, optional Cove Mind, the Welcome to Cove tour, and the separate Cove Everywhere PWA companion. Settings schema is v11, backup schema is v8, and Settings Studio has 12 sections. The tagged release remains historical; the sections below describe `main`.

### A calm workspace, not a widget demo

- **Five spatial stages** — Bento Dashboard (`1`), Ambient Home (`2`), Focus Sanctuary (`3`), Pure Stillness (`4`), and Stillwater (`5`): a reduced-chrome home with greeting, clock, date, centred search, and a Room switcher rail.
- **Stillwater (Horizon M1, unreleased)** — pressing `5` hides the floating corners and bottom micro-bar, centres the active Room name, greeting, clock, date, search, and Room rail, and keeps global shortcuts and the command palette available.
- **Rooms (Horizon M1, unreleased)** — named local workspace contexts. Starter Rooms **Plan**, **Read**, and **Write** remember visible Bento cards, Quick Access groups, atmosphere (accent, background, scene, gradient or solid), Focus Sound mix, and sound mode. Create up to 12 from the current setup, rename, retune, delete (at least one stays), switch from the TopBar or Stillwater rail, or press `r` to cycle. Everything stays in local settings and JSON backups.
- **Layout 2.0 (Horizon M1, unreleased)** — explicit per-card column spans (1–6) and row spans (1–3) with legacy `size` fallback, plus global or per-card **Airy / Balanced / Compact** density. The edit dock and Settings expose keyboard-operable controls with pressed states.
- **Bento widgets** — quick links, tab triage, notes, focus, read later, RSS, weather, clock, countdown, and a sandboxed embed. Resize, hide, pin, and reorder them.
- **Tab triage and sessions** — find duplicate domains, stale tabs, audible tabs, and common unread badges (now with an **Updates** filter and `Open first`). Save the current window or all windows as a named session without closing anything, paste validated URLs, rename, recapture, confirm-delete, and restore. Memory figures are clearly labelled estimates.
- **Search that answers** — bangs (`!g`, `!ddg`, `!gh`, `!yt`, `!w`, `!mdn`), arithmetic, percentages, unit conversions, world time, hex colours, and quick commands such as `focus 45`.
- **Command palette** — `Cmd/Ctrl+K` to reach tabs, sessions, notes, read-later items, stages, themes, sound modes, Quick Capture, Sidekick, Focus Review, Library, optional Cove Mind, and **Replay welcome tour & network defaults**.
- **Quick Capture and Sidekick (Horizon M4–M5, unreleased)** — `C` (or the right-click **Capture to Cove** menu, or inline `todo:`/`link:` palette capture) collects local tasks, notes, and links; `S` opens a read-only Sidekick briefing of your Room, focus, inbox, reading, notes, workspace, and sessions with no invented scores.

### Cove Discover

- **11 curated RSS/Atom sources** across tech, world, science, engineering, design, and business.
- **3 keyless public APIs** — Spaceflight News, DEV.to, and Hacker News Algolia. Add any custom RSS/Atom URL yourself.
- **On-device ranking** — an 18-hour freshness half-life, explicit topic choices, learned topic/source/keyword affinity, community points, unread state, and a diversity pass. Deterministic, local, and inspectable.
- **Feedback you can feel** — brief, full read, more/less like this. The profile lives in `chrome.storage.local` and is included in your backup.
- **Offline cache** — the feed plus up to 120 extracted articles in IndexedDB, with stale-while-revalidate refresh.

### A reader that respects the source

- Local article extraction strips scripts, navigation, and surrounding clutter.
- Story briefs give a summary and key points before you commit to the full read.
- Serif/sans typography, Glass/Paper/Ink surfaces, reading progress, and optional calm-reading audio. The reader adds serif/sans, three text sizes, Glass/Paper/Night paper tones, print, and standalone HTML export.
- **Library (Horizon M7, unreleased)** — merges Read Later with Discover articles already cached on the device. Full-text search with snippets, local Read Later tags and a tag filter, unread filter, offline-copy badges, open-in-reader, HTML export, print, and local removal with confirmation — all without network requests.
- **No paywall bypass.** If a publisher blocks extraction or requires a login, Cove links to the original.
- Read Later saves a page from the context menu, toolbar command, or palette, and can render it offline. Read Later items accept optional local tags (up to 20, lowercased, deduplicated).

### Focus without another subscription

- **Pomodoro** with configurable work/break durations, intentions, history, streaks, and daily completions.
- **Focus Review (Horizon M6, unreleased)** — a rolling seven-day summary (including today) of completed sessions, focused minutes, active days, average session, per-day chart, and top intentions. Completed sessions can be edited with a reflection note, deleted after confirmation, or repeated as a new sprint.
- **Site blocker** using `declarativeNetRequest`, for focus sessions, work hours, or both. It is a friction tool, not parental control or a security boundary.
- **Six procedural textures** — rain, café room tone, velvet noise, waves, pine wind, and **Deep Brown Noise**. No audio files are bundled.
- **Four Focus Sound modes** — Deep Work, Creative Flow, Calm Reading, and Recharge, each with its own procedural chord, modulation character, and texture blend. A speech-band filter gently reduces nearby conversation intelligibility.
- **Explainable sound suggestions** — Focus Sound can suggest a mode with a short visible reason drawn from local history or time of day; each suggestion can be dismissed and stays dismissed.
- **Not a medical device.** These are aesthetic and ergonomic tools; no clinical benefit is claimed. Sound suggestions are simple local heuristics, not clinical recommendations.

### Atmosphere and control

- Eight bundled scenic wallpapers, five accent presets, and smoked dark / frosted light / system auto themes.
- Cloud, wallpaper, gradient, solid, and local-image backgrounds; dim, blur, brightness, contrast, and vignette controls.
- Four self-hosted font pairings, three UI scales, three corner profiles, and four clock faces.
- A twelve-section searchable **Settings Studio**, including General & Profile, Atelier & Worlds, Rooms, Layout 2.0 spans/density, Cove Mind, Privacy & Feeds with a zero-tracking network ledger, and Backup & Updates.
- **Welcome to Cove (Horizon M8, unreleased)** — a first-run tour on a fresh profile with five network switches (Discover & RSS headlines, Weather forecast, Read Later metadata fetch, Live search suggestions, Site favicons). It makes no network request, closes with `Esc`, remembers dismissal, and can be replayed from Settings → General or the palette.
- Five interface languages — English, Hindi, Spanish, German, and Japanese — with English fallback.

### Studio — Worlds and Gallery (Horizon M2, unreleased)

- **Worlds** — named local scene + optics presets. Five read-only starter Worlds ship (**Cloud Sanctuary**, **Still Horizon**, **Aurora Fjord**, **Kyoto Rain**, **Twilight Café**) plus up to 12 custom Worlds. Each captures an accent preset, a bundled scene, Cloud Sky, gradient, or solid canvas, and optics. Local uploads and remote URLs are never captured. Apply from Settings → Atelier & Worlds or the Studio Gallery; save from the current look, rename, recapture, and confirm-remove custom Worlds. Applying a World captures the active Room, and Worlds travel in JSON backups.
- **Studio Gallery** — lazy-loaded sheet from the bottom micro-bar, side dock, or command palette. Bundled 4K scenes with local luminance badges, Worlds chips with inline save, Brightness / Scrim Dim / Backdrop Blur sliders, Auto-Brightness Adapt and Chameleon Accent toggles, Frosted Light / Smoked Dark buttons, and a Full Studio handoff to Settings → Atelier & Worlds. `Esc` closes it and restores focus.
- **Atelier & Worlds** — the renamed Appearance settings section (11 sections at M2; 12 after M7 added Cove Mind) embeds the Worlds card alongside the existing atmosphere controls.

### Workspace and sessions (Horizon M3, unreleased)

The tab workspace is browser-aware and stored locally:

- **Workspace summary:** Bento tab triage reads live tabs, windows, and colored/named tab groups through the existing `tabs` and `tabGroups` permissions. A workspace bar shows window and group counts plus up to four group chips; the footer reports live workspace items. In the plain web preview, the workspace stream combines user-launched URLs and live `BroadcastChannel` peers rather than browser tabs.
- **Updates filter:** tabs whose titles carry common unread badge formats (for example `(3) Inbox` or `[1] Threads`) appear under **Updates** with a count badge and an `Open first (N)` button.
- **Per-window colored domain grouping:** `Group N domain(s)` groups ungrouped, non-pinned domains with at least two HTTP(S) tabs in the same window, using a deterministic color per domain. Existing groups, pinned tabs, and single-domain tabs are left untouched.
- **Saved tab sessions:** the lazy-loaded Tab Sessions sheet saves the current window (default) or all windows, creates sessions from pasted HTTP(S) URLs, renames inline, recaptures from the current window (with an `updated` label), confirms deletes in two steps, and expands rows to show pinned markers and group tags. Restore opens a new focused window with the saved tabs (pins and groups best-effort).
- **Command palette:** `Save current window tabs as session`, `Save all windows as session` (only when multiple windows are open), `Recapture "<latest>" from this window`, session restore entries with group counts/names, `Group open tabs by domain (per window)`, and `Browse & restore saved tab sessions`.

### Optional Cove Mind (Horizon M7, unreleased)

Cove Mind is an **optional AI bridge, off by default**. No provider, model, or API key ships with Cove. If you enable it and configure an OpenAI-compatible chat-completions endpoint (HTTPS anywhere, or loopback HTTP on `localhost` / `127.0.0.1` / `[::1]`; no credentials in the URL) plus a model name, you can run three tasks on a source from the reader, a saved Read Later item, a note, or pasted text:

- **Summarize**, **Action checklist**, and **Questions**.
- Source text is capped at 12,000 characters and wrapped in untrusted-data markers so web/article content is treated as data, not instructions.
- A checklist can be written to Notes only after you press **Confirm write** — nothing writes automatically.
- The API key lives only in memory and `sessionStorage` (`cove:mind-key`), is sent as `Authorization: Bearer <key>` only when non-empty, and is never written to settings, backups, or logs. Each explicit request increments the in-session network ledger (`networkLedger.mind`).
- If you never enable it, no AI request is made. Output can be wrong; you supply and are responsible for the endpoint.

### Cove Everywhere (Horizon M8, unreleased)

**Cove Everywhere** is a separate, installable **offline PWA companion** built from the same repository to `dist-everywhere/` (never inside `dist/` or the extension archives). It is for reading, capture, and notes continuity — not a mobile new-tab override, hosted service, or sync mechanism.

- Tabs: **Read Later** (with offline reading), **Notes**, **Quick Capture**, and **Continuity** (export/import the same `CoveFullExport` JSON as the extension, through shared validators and migrations).
- A generated service worker (`sw.js`, generated at build time) precaches the app shell with a content-hash cache (`cove-everywhere-<hash>`), activates immediately, cleans old Cove caches, serves same-origin GET requests cache-first, falls back to `/index.html` for navigations, and leaves cross-origin requests untouched.
- Uses no network calls, no account, no sync, and no extension APIs. Data lives in the PWA origin's storage using the same plain-web shapes (`cove:` localStorage keys, `cove_local_db` / `read_later` IndexedDB).
- Preview locally with `npm run preview:everywhere` (port 4174) after `npm run build:everywhere`.

---

## Cove compared

The comparison below is about **product categories**, not vendor checklists. Features and prices change; verify current details with each product. This is not a benchmark or a security audit.

| | **Cove** | Default browser tab | Wallpaper dashboard | Cloud RSS reader | Dedicated focus app |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Account required | **No** | No | Usually no | Usually yes | Usually yes |
| Ads in the start page | **No** | Often | Plan-dependent | Plan-dependent | No |
| Local-first data | **Yes** | N/A | Mostly | No | Varies |
| RSS aggregation | **11 curated + 3 APIs + custom** | No | Rare | Yes | No |
| Offline article reader | **Up to 120 articles + Library search/tags** | No | No | Plan-dependent | No |
| Focus timer + blocker + weekly review | **Yes** | No | Sometimes | No | Yes |
| Procedural audio | **Yes, no audio files (4 modes, 6 textures)** | No | Loops or none | No | Usually loops |
| Tab triage + sessions | **Yes** | No | Rare | No | No |
| Optional AI | **Off by default; bring your own endpoint** | Varies | Rare | Plan-dependent | No |
| Offline companion PWA | **Yes (Everywhere: reading, capture, notes)** | N/A | No | Plan-dependent | No |
| Source available | **Apache-2.0** | No | Rare | No | Rare |
| Price | **Free** | Free, ad-supported | Free + paid tiers | Free + paid tiers | Subscription |

Cove is a poor fit if you need multi-device sync today, team feed workflows, a produced music library, formal accessibility certification, or managed enterprise deployment. See the full, honest [comparison](docs/comparison.md) and [limitations](docs/features.md#honest-limitations).

---

## Install

> **Status:** `v0.1.3` is installed manually. It is not on the Chrome Web Store or Firefox Add-ons yet. Do not trust a store listing claiming to be Cove.

### Chrome, Brave, Arc, or Edge

1. Download the latest **Chrome MV3** ZIP from [GitHub Releases](https://github.com/DevAnimecx/cove/releases/latest).
2. Unzip it into a permanent folder.
3. Open `chrome://extensions` (or `brave://extensions`, `arc://extensions`, `edge://extensions`) and enable **Developer mode**.
4. Choose **Load unpacked** and select the unzipped folder.
5. Open a new tab.

### Firefox 140+ or Zen

1. Download the latest **Firefox MV3** ZIP.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on** and select the ZIP or its `manifest.json`.
4. For a persistent install, use Firefox Developer Edition/Nightly via `about:addons` → **Install Add-on From File**.

### Verify a download

Release archives include SHA-256 checksums and a manifest:

```bash
sha256sum -c SHA256SUMS.txt        # macOS/Linux
Get-FileHash .\cove-chrome-mv3-v0.1.3.zip -Algorithm SHA256   # Windows PowerShell
```

Build provenance, artifact names, and rollback steps are documented in [Releasing](docs/releasing.md).

---

## Build from source

**Requirements:** Node.js `>=22.18.0` (the unit tests use `--experimental-strip-types`).

```bash
git clone https://github.com/DevAnimecx/cove.git
cd cove
npm ci
npm run dev
```

Create and verify a release build:

```bash
npm run typecheck      # strict TypeScript check
npm test               # 149 unit tests across 21 files
npm run build          # extension + Everywhere (dist-everywhere/) + Chrome/Firefox ZIPs + checksums
npm run test:core      # 3 integration audits: MV3/CSP + lazy registry, product integrity, Everywhere
npm run budget         # initial 140 KB, lazy 45 KB, Everywhere 45 KB, background 10 KB, total 320 KB
npm run test:e2e       # 41 Playwright smoke/M1–M6/Everywhere/axe tests against offline fixtures
npm run test:visual    # 6 platform-specific visual baselines (47 Playwright tests total)
npm run verify         # validate release artifacts
npm run release:check  # chain typecheck, test, build, core, budget, E2E, verify (no visual)
```

The repository targets Node 22, uses Vite 6 and Svelte 5, and packages Chrome and Firefox variants with the same source. The [contributing guide](docs/contributing.md) covers layout, conventions, and the PR process.

---

## Architecture

Cove has no backend. The new tab is a Svelte application; a Manifest V3 service worker handles browser-level jobs; storage is split between `chrome.storage.local` and IndexedDB. A separate Vite build emits the Cove Everywhere PWA companion to `dist-everywhere/` with its own generated service worker.

```mermaid
flowchart LR
    A[index.html] --> B[boot-theme.ts]
    B --> C[Pre-paint theme]
    A --> D[Svelte 5 new tab]
    D --> E[Reactive store]
    E --> F[chrome.storage.local]
    E --> G[IndexedDB]
    D --> H[Web Audio graph]
    D --> I[Discover aggregator]
    I --> J[RSS + keyless APIs]
    I --> K[Local article extraction]
    K --> G
    D -. explicit request only .-> N[Your Cove Mind endpoint]
    L[MV3 service worker] --> F
    L --> M[Tabs, sessions, blocker, Capture to Cove]
    D <--> L
    O[Everywhere PWA + sw.js] --> G
```

- **Pre-paint boot** applies cached theme, font, scale, corner, and language attributes from `localStorage` before the app mounts. This prevents a white flash; it is not a literal zero-millisecond startup guarantee.
- **One store, one mutation point.** `src/lib/state.svelte.ts` owns persistent state, sanitation, cache invalidation, and first-run defaults. Every overlay (including Settings Studio, Library, Cove Mind, Onboarding, Quick Capture, Sidekick, Focus Review) is a lazy dynamic import, and the side dock's Tools panel lazy-loads on first open.
- **Discover has two transports.** The installed extension fetches feeds directly under host permissions; the Vite dev server provides same-origin `/api/*` middleware for local preview only. No production Cove API exists. Cove Mind, when configured, is the only Horizon addition that can leave the device, and only on explicit requests to the user's endpoint.
- **The worker stays small (1.7 KB).** It handles two context menus (**Save to Cove Read Later**, **Capture to Cove**), commands, 15-minute session snapshots, tab activity, and blocker rules. It does not fetch news, run the smart engine, or synthesize audio.
- **Least-privilege manifest, unchanged since M0.** Cove requests `storage`, `tabs`, `tabGroups`, `contextMenus`, `declarativeNetRequest`/`declarativeNetRequestWithHostAccess`, and `alarms`. Saved sessions live in Cove storage and bookmark import reads a file you pick, so `chrome.sessions` and `chrome.bookmarks` are not requested.
- **Separate companion build.** `npm run build:everywhere` emits `dist-everywhere/` (never inside the extension archive): `everywhere.webmanifest`, 192/512 icons, bundled fonts, and a generated `sw.js` that precaches 10 shell files. It shares validators/migrations and `CoveFullExport` JSON with the extension and uses no extension APIs.

Read the full [architecture](docs/architecture.md), [data model](docs/data-model.md), and [security model](docs/security.md).

---

## Privacy and security

Cove is **local-first, not network-silent**. The default build is a working newsroom, weather card, and favicon-rich workspace, so several network features are enabled by default. Each can be turned off, and the first-run **Welcome to Cove** tour presents those switches without making a request. Cove Everywhere makes no network calls at all.

**What never happens**

- No Cove account, no Cove sync service, no Cove analytics endpoint.
- No ad network, sponsored feed, session replay, heatmap, or A/B testing SDK.
- No Google Fonts or font CDN; all fonts are bundled.
- No remote JavaScript, remote CSS, or remote audio.
- No default AI provider, model, or endpoint; no API key in settings or backups.
- No paywall bypass.

**What can leave your device**

| Feature | Destination | Default | Control |
| :--- | :--- | :---: | :--- |
| Discover feeds + APIs | 11 publisher feeds; Spaceflight News, DEV.to, HN Algolia | On | Settings → Privacy & Feeds, or Welcome tour |
| RSS widget | Up to 5 feed URLs | On | Settings → Privacy & Feeds, or Welcome tour |
| Weather | Open-Meteo forecast + geocoding | On | Settings → General, or Welcome tour |
| Search suggestions | DuckDuckGo autocomplete | On | Settings → Search, or Welcome tour |
| Favicons | Google / DuckDuckGo favicon services | On | Settings → Search / Appearance, or Welcome tour |
| Read-later metadata | The page you save | On | Settings → Privacy & Feeds, or Welcome tour |
| Unsplash wallpaper | `images.unsplash.com` | **Off** | Enable explicitly in Atmosphere |
| GitHub update check | `api.github.com/repos/DevAnimecx/cove/releases/latest` (release tag only) | On in the installed extension; cached 6 hours | No in-product switch; block `api.github.com` to stop it; no request in web preview or Everywhere |
| GitHub update download | `github.com/DevAnimecx/cove/releases/latest/download/...` | **Off until you press Download** | Do not press Download |
| Cove Mind (optional AI) | The OpenAI-compatible chat-completions endpoint you configure (HTTPS or loopback HTTP, no credentials in URL) | **Off** | Keep disabled, clear the endpoint, or close the dialog |

The installed extension checks the public latest GitHub release tag on a new tab at most once every six hours (and when you press **Check** in Settings → Backup & Updates). The request carries no Cove identifier, settings, history, or reading data; it is not one of the Welcome tour's five switches and is not counted in the in-session network ledger. Pressing **Download** for a newer release fetches the official ZIP from GitHub. Web preview and Everywhere make no GitHub request.

Cove Mind sends only the selected source text (capped at 12,000 characters and wrapped in untrusted-data markers), the task instruction, and the model name, and only when you explicitly run Summarize, Action checklist, or Questions. An API key typed for the session is sent only as `Authorization: Bearer <key>`, kept in memory/`sessionStorage` (`cove:mind-key`), and never stored in settings or backups.

Publishers and public services can see your IP address and request timing, like any web request. They do not receive a Cove identity or analytics payload. For the complete endpoint-level ledger, defaults, retention, and deletion steps, read [Privacy](docs/privacy.md).

Security reports should go through **GitHub Security Advisories**, not a public issue. See [SECURITY.md](SECURITY.md) and the [threat model](docs/security.md).

---

## Performance

Cove measures **code weight**, not total download size. On the current `main` build (Horizon M8, unreleased after `v0.1.3`):

```text
Initial new-tab path (gzip)
  122.6 KB  new tab JS
   12.0 KB  new tab CSS
    3.4 KB  pre-paint theme CSS
    0.9 KB  triage core
    0.5 KB  pre-paint theme JS
---------
  139.3 KB  initial / 140 KB budget

Lazy surfaces (loaded on demand, 45 KB per-surface cap)
   30.0 KB  Settings Studio
   11.9 KB  Cove Mind
   10.7 KB  Cove News reader
    9.6 KB  Discover
    7.9 KB  Library
    5.5 KB  Smart Engine inspector
    4.9 KB  Sound Sanctuary
    4.9 KB  Tab sessions
    4.8 KB  Focus Review
    4.5 KB  Quick Capture
    4.3 KB  Studio Gallery
    4.1 KB  Sidekick
    4.0 KB  Welcome tour
    3.3 KB  Command palette
    2.6 KB  side dock Tools panel
    2.6 KB  library (shared chunk)
    2.0 KB  Edit layout bar
    1.8 KB  mind (shared chunk)

Everywhere PWA companion
   37.2 KB  assets/index-*.js
    4.4 KB  assets/index-*.css
---------
   41.6 KB  Everywhere entry / 45 KB budget
    0.7 KB  sw.js (10 precache files)

Totals
    1.7 KB  background service worker / 10 KB budget
  289.2 KB  total runtime JS + CSS including Everywhere / 320 KB budget
```

The budgets include every `.js` and `.css` file in `dist/` (plus Everywhere's runtime files in `dist-everywhere/`), measure the initial entry path, each lazy surface, and the Everywhere entry separately, exclude wallpapers, fonts, HTML, icons, manifests, and runtime caches, and fail CI when any limit is exceeded. The full archive is larger because eight wallpapers and four font families are bundled locally; Everywhere adds its own icons and fonts in `dist-everywhere/`.

Other deliberate choices: no runtime framework download, lazy-loaded studios and overlays, no third-party fonts, no audio files, local wallpapers, bounded feed/article batches, LRU eviction, lead-story/hover prefetch, and a small precaching service worker for Everywhere. The project does **not** yet ship a reproducible cold-paint benchmark; treat paint claims as design intent until a harness exists. See [Performance](docs/performance.md) for methodology and caveats.

---

## Keyboard-first

| Shortcut | Action |
| :--- | :--- |
| `/` | Focus search on Bento, Ambient, or Stillwater; open the palette on other stages |
| `Cmd/Ctrl+K` | Command palette across tabs, sessions, notes, and commands |
| `D` | Toggle Cove Discover |
| `C` | Open Quick Capture inbox |
| `S` | Open Sidekick (read-only local briefing) |
| `M` | Toggle Sound Sanctuary |
| `R` | Cycle Rooms (when more than one exists) |
| `1` `2` `3` `4` `5` | Bento · Ambient · Focus · Stillness · Stillwater |
| `,` or `Cmd/Ctrl+,` | Settings Studio |
| `Cmd/Ctrl+J` | Smart Engine studio |
| `Cmd/Ctrl+Shift+S` | Save the current window as a session |
| `Cmd/Ctrl+Shift+L` | Save the active tab to Read Later |
| `Esc` | Close the topmost surface |

The full list, search syntax, and inline commands are in [Keyboard shortcuts](docs/keyboard-shortcuts.md).

---

## FAQ

### Is Cove free and open source?

Yes. Cove is licensed under **Apache-2.0**. There is no paid tier, subscription, account, or advertising. You can read the source, build it yourself, and modify it under the license.

### Does Cove require an account or cloud sync?

No. There is no Cove account and no Cove sync service. Settings (schema v11, including Rooms, Worlds, reader preferences, Focus notes, and the Cove Mind endpoint/model — never the API key), notes, Quick Capture items, sessions, feeds, Read Later tags, and the Smart Engine profile live in browser storage. To move data, export a JSON backup (schema v8) from **Settings → Backup & Updates**; it includes Rooms, Layout 2.0, Worlds, Read Later tags, Focus notes, and reader preferences, and imports with validation and forward migrations.

### Does Cove include AI?

Only as **optional Cove Mind**, which is off by default. No provider, model, or API key ships with Cove. If you enable it and configure an OpenAI-compatible endpoint (HTTPS or loopback HTTP), you can run Summarize, Action checklist, or Questions on a reader article, saved item, note, or pasted text. Source text is capped at 12,000 characters and treated as untrusted data; writing a checklist to Notes requires **Confirm write**; the key lives only in memory/`sessionStorage` and is never stored in settings or backups.

### Does Cove collect telemetry?

No. Cove includes no analytics, crash reporting, advertising SDK, session replay, or telemetry endpoint. It does make network requests for features such as RSS, weather, article extraction, and optional favicons; those go to the destinations listed in the [privacy ledger](docs/privacy.md#network-ledger), not to a Cove analytics service. The installed extension also checks the public latest GitHub release tag at most every six hours for its update badge (cached locally, no user data sent). Cove Mind contacts only the endpoint you configure and only on explicit requests.

### Does Cove work offline?

The shell, fonts, wallpapers, notes, settings, Rooms, Focus timer, Focus Review, Quick Capture, Sidekick, Library, sound engine, and cached articles work offline. Discover shows its last cached feed, and up to 120 cached full articles remain readable. New feeds, uncached articles, weather refreshes, and optional images need a network. The separate **Cove Everywhere** PWA companion is fully offline after install: its service worker precaches the shell, and Read Later, Notes, Quick Capture, and Continuity work with no network connection.

### What is Cove Everywhere?

A separate, installable offline **PWA companion** built from the same repository to `dist-everywhere/`. It offers Read Later, Notes, Quick Capture, and Continuity (export/import the same `CoveFullExport` JSON as the extension). It makes no network calls, needs no account, uses no extension APIs, does not sync automatically, and is not a mobile new-tab override.

### What is the Welcome to Cove tour?

On a fresh profile, a first-run modal explains five network features with per-feature switches (Discover & RSS headlines, Weather forecast, Read Later metadata fetch, Live search suggestions, Site favicons). It makes no network request, closes with `Esc`, remembers dismissal, and can be replayed from Settings → General or the palette command **Replay welcome tour & network defaults**.

### How many news sources does Discover include?

**11 curated RSS/Atom sources + 3 keyless public APIs** (Spaceflight News, DEV.to, Hacker News Algolia), plus any custom RSS/Atom feeds you add. The exact list is in [Discover](docs/discover.md#sources).

### Is Focus Sound medically proven?

No. It is a procedural ambient synthesizer with adjustable modulation, not a medical device. It does not claim to treat ADHD, anxiety, sleep disorders, tinnitus, or any other condition. If you experience discomfort, stop and consult a professional.

### Is Cove on the Chrome Web Store or Firefox Add-ons?

Not in `v0.1.3`. Installation is manual from GitHub Releases. Store submission is a roadmap item, not a current claim.

More answers: [FAQ](docs/faq.md).

---

## Roadmap

**Now** - Cove 1.0 "Horizon": M0 platform reset and split budgets; M1 Stillwater (Stillwater home, Rooms, Layout 2.0); M2 Studio (Worlds, lazy Studio Gallery, Atelier & Worlds); M3 Workspace & Tabs (workspace summary, Updates filter, per-window colored domain grouping, scoped/editable/restorable tab sessions); M4 Command & Quick Capture; M5 Sidekick; M6 Focus Review, sound suggestions, and Deep Brown Noise; M7 Library, reader typography, and optional Cove Mind; M8 Welcome tour and the Cove Everywhere companion — all on `main`, unreleased after `v0.1.3` (settings schema v11, backup schema v8).  
**Next** - Store packaging, a reproducible performance harness, signed release automation, cross-version backup round-trip coverage, and broader offline reading.  
**Later** - Optional encrypted export, broader locale coverage, and a formal accessibility audit (beyond automated axe checks).  
**Non-goals** - engagement optimization, ad tech, cloud sync that requires an account, paywall bypass, autonomous unconfirmed AI actions, default network calls, and medical claims.

Read the detailed [roadmap](docs/roadmap.md) and [non-goals](docs/roadmap.md#non-goals).

---

## About the project

Cove is named after a sheltered edge of a larger body of water: a quiet place beside the open web, not another market square. The project is maintained by [DevAnimecx](https://github.com/DevAnimecx) and is currently pre-1.0.

The design principles are simple: keep the surface calm, keep the data local, measure what you claim, and label what is not finished. The project does not sell attention, does not run a recommendation server, and does not add a feature that only works by taking more from the user.

If Cove is useful to you, star the repository, report a specific broken feed, or contribute an accessibility fix or translation. Those are worth more than a generic “nice project.”

---

## Contributing

Contributions are welcome — especially accessibility fixes, translations, feed compatibility reports, documentation corrections, and edge-case tests. Security issues should go through [SECURITY.md](SECURITY.md), not a public issue.

```bash
npm ci
npm run dev          # local preview at http://localhost:5173
npm run release:check
```

Read [CONTRIBUTING.md](CONTRIBUTING.md), the [documentation hub](docs/README.md), and the [code of conduct](CODE_OF_CONDUCT.md) before opening a pull request.

---

## License

Copyright © 2026 DevAnimecx.

Licensed under the [Apache License, Version 2.0](LICENSE). You may use, modify, and distribute Cove under the license terms, including commercially, with notices preserved. The project does not provide a commercial support contract.

<div align="center">

**Cove** · _Your calm corner of the web._

[Source](https://github.com/DevAnimecx/cove) · [Releases](https://github.com/DevAnimecx/cove/releases) · [Issues](https://github.com/DevAnimecx/cove/issues) · [Discussions](https://github.com/DevAnimecx/cove/discussions) · [Security](SECURITY.md)

[![Star History Chart](https://api.star-history.com/svg?repos=DevAnimecx/cove&type=Date)](https://star-history.com/#DevAnimecx/cove&Date)

</div>
