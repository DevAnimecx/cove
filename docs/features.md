# Features

Cove is one new tab with several layers: a workspace, a reading room, a focus stage, an optional adaptive engine, and an optional AI bridge. This page describes what each surface actually does in the current build (`v0.1.3` plus unreleased Horizon M1–M8 on `main`, settings schema v11, backup schema v8) and where the limits are. **Cove Everywhere**, a separate offline PWA companion, is built from the same repository; see [Everywhere](#cove-everywhere-horizon-m8-unreleased).

## The new tab workspace

### Spatial stages

Press `1` to `5` outside an input to switch stages:

| Key | Stage | What it is for |
| :--- | :--- | :--- |
| `1` | Bento Dashboard | Widget grid, quick links, notes, read later, tab health, focus card |
| `2` | Ambient Home | Large clock and search over the current atmosphere |
| `3` | Focus Sanctuary | Pomodoro, intention, soundscape, and blocker controls |
| `4` | Pure 4K Stillness | Wallpaper only; the command palette and shortcuts still work |
| `5` | Stillwater | Calm home with reduced chrome: greeting, clock, date, search, and a Room switcher rail |

`r` cycles through Rooms when more than one exists. Discover is a separate side-navigation view rather than a numbered stage.

### Rooms (Horizon M1, unreleased)

Rooms are named local workspace contexts, stored in settings (current schema v11; Rooms arrived in v9 alongside Layout 2.0, Worlds in v10, and reader/Cove Mind/onboarding fields with the six-texture sound mix in v11). The three starter Rooms are **Plan** (the classic dashboard defaults), **Read** (Quick Access, Read Later, RSS; Harbor/pastel horizon; Calm Reading sound), and **Write** (Quick Access, Focus, Notes; work/dev groups; Nordic/zen garden; rain + café with Creative Flow mode).

Each Room remembers visible Bento cards, Quick Access groups, atmosphere (accent preset, background type, curated scene, gradient, solid colour), and Focus Sound mix/mode. Switching captures the live state back into the outgoing Room, then restores the incoming one. Settings → Rooms can create a Room from the current setup (up to 12), rename, retune, delete (the last Room cannot be removed), and switch. The TopBar Room tab and Stillwater's Room rail also switch Rooms, and `R` cycles them. Rooms are included in JSON backups and never leave the device. Circadian wallpaper auto-evolution applies only to the primary Plan Room; other Rooms keep their saved scene.

### Search and command palette

The search field supports:

- direct web search,
- `!bangs` for configured engines (`!g`, `!ddg`, `!gh`, `!yt`, `!w`, `!mdn`, `!sp` by default, plus custom engines),
- instant answers for arithmetic, percentages, unit and currency-style conversions, world time, hex colours, and quick focus commands,
- fuzzy switching to open tabs, quick links, notes, sessions, and read-later items,
- `>` commands and inline commands such as `note:`, `todo:`, `task:`, `capture:`, `link:`, `weather:`, `new session:`, and `read later:`.

`Cmd/Ctrl+K` opens the full command palette. It is the fastest path to tab operations, sessions, sound modes, layouts, Worlds, the Studio Gallery, Quick Capture, Sidekick, Focus Review, Library, optional Cove Mind, replaying the welcome tour, settings, and the smart engine.

### Quick Capture (Horizon M4, unreleased)

Press `C` (outside an editable field), open **Tools** in the side dock and choose **Quick Capture**, choose **Open Quick Capture Inbox** in the command palette, or right-click a selection, page, or link and choose **Capture to Cove**. The lazy-loaded sheet creates local tasks, notes, and links without making a network request; right-click captures are queued in extension storage and drained into the inbox on the next new-tab load.

- **Kinds:** Task, Note, and Link chips choose how the entry is stored; `task:`/`todo:`, `note:`, or `link:` typed at the start of the composer overrides the chip. `Enter` captures, `Shift+Enter` inserts a newline. When no kind is supplied at all (for example a future quick-capture caller), a bare host or `https://` URL defaults to a link.
- **Links:** credential-free `http(s)` only; bare hosts become `https://`; labelled links such as `Harbor story https://example.com/story` keep the label while storing the full URL. Unsafe schemes such as `javascript:` are rejected in place and stay in the composer for correction.
- **Inbox:** up to 500 items, 2000 characters each, stored locally in `cove:captures` (web preview) / `captures` (extension). Open items are listed first; done tasks move to a separate Done group with `Clear done (N)`. The Quick Capture count chip in the side dock's Tools panel counts open items only.
- **Conversions:** a task can be appended to the pinned Notes scratchpad as `- [ ] …`; a note can be saved as its own local note with a title taken from its first line; a link can be moved to Read Later with its label preserved. Converting removes the item from the inbox. Read Later metadata fetching follows the user's existing Read Later metadata setting.
- **Palette:** inline `todo: Water the plants` (also `task:` or `capture:`) and `link: Quiet article https://example.com/quiet` capture straight to the inbox without opening the sheet.
- **Accessibility:** the dialog focuses the composer on open, traps Tab/Shift+Tab, closes with `Escape`, and returns focus to the dock's Tools button.
- **Backup:** capture items travel in JSON backups (schema v8; introduced in v7) and are sanitized on import; older backups import cleanly with an empty inbox.

### Sidekick (Horizon M5, unreleased)

Press `S` outside an editable field, open **Tools** in the side dock and choose **Sidekick**, or choose **Open Sidekick** in the command palette. Sidekick is a lazy-loaded local briefing panel that restates what is already on this device:

- **Home and focus:** active Room and stage, focus phase and remaining time, intention, completed sessions today, and streak days.
- **Inbox and reading:** open Quick Capture items, Read Later unread/saved counts, and pinned or recent Notes.
- **Workspace:** live tab/window/group counts, duplicates, stale tabs, updates, and audible tabs from the same workspace summary the Bento triage uses.
- **Handoffs:** buttons open Quick Capture, Focus, Tab Sessions, or the command palette so the next action is one click away.

Sidekick is presentational and read-only. It makes no network request, writes nothing, and invents no scores, streaks, or recommendations. Its dialog traps Tab/Shift+Tab focus, closes with `Escape`, and returns focus to its opener.

### Bento widgets

Available widgets: quick links, tab triage, notes, focus, read later, RSS, weather, clock, countdown, and a sandboxed embed. Widgets have small, medium, and large legacy sizes, and can be hidden, pinned, and reordered in edit mode.

Layout 2.0 adds explicit per-card column spans (1–6) and row spans (1–3) plus global or per-card **Airy / Balanced / Compact** density. Span controls clamp to the safe range, and legacy `size` values keep mapping to derived spans until a card is edited. Settings → Bento Layout and the edit dock expose keyboard-operable buttons with `aria-pressed` states.

The layout is responsive from narrow mobile widths to ultrawide displays. The grid is intentionally not free-form: bounded spans keep the page legible and prevent a single card from taking over the screen.

### Quick links

Quick links are grouped by context: work, personal, or both. Each Room chooses which groups are visible. Time-aware mode can show the relevant group during work hours. Icons come from the tab, a custom image, a generated brand mark, or an optional favicon service.

### Tab triage (Horizon M3, unreleased)

The triage engine reads real browser tabs through the `tabs` permission and reads tab-group titles/colors and the current window through `tabGroups` and `windows`. It reports:

- live tabs, windows, named/colored tab groups, pinned, audible, and suspended counts in a workspace summary bar with group chips,
- duplicate domains,
- stale tabs based on last access,
- audible tabs,
- heavy tabs by an estimated RAM heuristic,
- unread counts parsed from common title badge formats, with an **Updates** filter and an `Open first (N)` action.

Actions include deduplicating, suspending stale tabs, muting audio tabs, grouping by domain, and a combined smart sweep. **Group by domain** works per window: it only groups ungrouped, non-pinned domains that have at least two HTTP(S) tabs in the same window, creates colored browser tab groups via `chrome.tabs.group` and `chrome.tabGroups.update` (with a deterministic color and the domain name as the group title), and leaves existing groups, pinned tabs, and single-domain tabs untouched. Grouped rows show a color dot and title. In the plain web preview, grouping updates the local workspace stream instead of browser groups. Triage filters are Open, Duplicates, Stale, Updates (shown when a tab has a parsed unread count), and Audio (always in the extension, or in the web preview when audio tabs exist); empty filters show a plain-language message. Estimates are labelled as estimates; Cove does not claim to read actual per-tab memory. Grouping uses `chrome.tabs.group` and best-effort `chrome.tabGroups.update`; if the browser lacks `tabs.group`, the action falls back to updating the local workspace stream (the same path as the plain web preview).

### Sessions (Horizon M3, unreleased)

Save the current window as a named session (the default) or all windows, without closing anything. The Tab Sessions sheet is lazy-loaded and opens from the Bento tab widget, the side dock's Tools panel, or the command palette.

- **Scoped save:** `This window (N)` counts current-window HTTP(S) tabs; `All windows (M)` includes every window. Only HTTP(S) tabs are captured, deduplicated by URL, capped at 100 tabs per session and 200 saved sessions, with names normalized to 120 characters.
- **Paste URLs:** create a session from pasted lines (one URL per line). Bare hosts become `https://`; other schemes such as `javascript:`, `data:`, `ftp:`, or `mailto:` and URLs with credentials are rejected; duplicates collapse.
- **Stored fields:** URL, title, domain, pinned state, group name (80-character whitespace-collapsed cap; unnamed real browser groups fall back to a colour label), and an optional `updatedAt` timestamp stamped by recapture.
- **Edit and delete:** inline rename (blank names are rejected), recapture from the current window (replaces saved tabs and stamps `updatedAt`, shown as an `updated` label), and a two-step delete confirmation where Cancel or `Escape` keeps the session. Expanded rows list the saved tabs with group dots/titles and pinned markers.
- **Restore:** opens a new focused browser window with the saved HTTP(S) URLs in order, applying pins and grouped clusters best-effort through `chrome.windows.create`, `chrome.tabs.update`, and `chrome.tabs.group`. The plain web preview prepends restored tabs to the local workspace stream (80 items max) and opens the first URL. Restoring is non-destructive; existing windows stay open.
- **Focus:** the dialog uses `role="dialog"` with `aria-labelledby`, traps Tab/Shift+Tab focus, focuses itself on open, and returns focus to its opener on close. `Escape` cancels an active rename or delete confirmation before closing the dialog.
- Sessions live in `chrome.storage.local` (or the prefixed `localStorage` fallback in the web preview) and are included in JSON backups.

### Notes

A local scratchpad with pinning and Markdown rendering. Markdown is sanitized before rendering: raw HTML is escaped, and `javascript:` or `data:` links are rejected.

### Read later

Save a page from the context menu, the toolbar command, the palette, or the reader. Cove extracts readable text locally and stores it in IndexedDB. The queue supports read/unread state, search, local tags, and offline reading.

Metadata fetching can be disabled; it is on by default. Without it, Cove keeps the title and URL you saved; with it, Cove fetches the page to improve the summary and image.

### Library and Reader typography (Horizon M7, unreleased)

**Library** is a lazy-loaded sheet (palette: **Open Library**) that merges saved Read Later items with Discover articles already cached in IndexedDB. It searches titles, domains, notes, tags, and stored article text with snippets, filters by tag or unread state, shows which entries have an offline copy, and can open an entry in Read Later or the Cove News reader. Entries can be exported as standalone sanitized HTML, printed, or removed locally after confirmation. Library never fetches.

- **Tags:** Read Later items accept up to 20 optional tags, added and removed in Library; each is trimmed, lowercased, and capped at 40 characters, with duplicates dropped. Empty tag lists are omitted. Tags travel in JSON backups (schema v8).
- **Reader controls:** the Cove News reader exposes serif/sans `fontMode`, Small/Medium/Large `fontScale`, and Glass/Paper/Night `paperTone` controls. These are stored in `settings.reader`.
- **Print and export:** the Cove News reader adds **Print** and **Export HTML** actions that build a standalone document from the sanitized article; Library offers the same for saved/cached entries.

### Weather

Weather is enabled by default and can be disabled. It uses Open-Meteo for current conditions, a five-day forecast, humidity, UV, wind, sunrise, and sunset. Location can be set by city search or browser geolocation. The last response is cached so the card can render offline.

### Countdowns and embeds

Countdowns store a label and target date locally. Embeds accept an HTTPS URL and render in an iframe with a sandbox; sites that refuse framing will not work, and Cove does not try to circumvent that.

## Cove Discover

Discover is a two-pane newsroom. The left rail holds topics and saved stories; the right pane holds the feed. It is reachable with `D` or the side dock.

- 11 curated RSS/Atom sources across tech, world, science, engineering, design, and business.
- Three keyless public APIs: Spaceflight News, DEV.to, and Hacker News Algolia.
- Custom RSS URLs you add yourself.
- Topic ranking that learns from reads, saves, boosts, and "less like this" feedback.
- Story brief with a summary and key points.
- Cove News reader with a clean article view, reading progress, and optional calm-reading audio.
- IndexedDB cache for the feed and up to 120 full articles.

Discover is not a full-text archive and does not bypass paywalls. If extraction fails, the original link remains available. See [Discover](discover.md).

## Focus

### Pomodoro

Configurable work, short break, and long break durations, an intention field, session history, streaks, and a daily completion count. The timer can start from a quick focus command or the focus stage.

### Site blocker

A domain list can be enforced during focus sessions, work hours, or both. Enforcement uses `declarativeNetRequest` rules that redirect matching main-frame requests to a local blocked page. A five-minute pause is available from that page. The blocker is a friction tool, not a security boundary; a user with extension access can disable it.

### Focus Review and session notes (Horizon M6, unreleased)

The lazy **Focus Review** sheet (palette: **Open Focus Review**) summarizes a rolling seven-day window that includes today: session count, focused minutes, active days, average session length, a per-day bar chart, and top intentions. Completed sessions without a saved intention are labelled **Deep Work**. Each completed session can be edited (intention and reflection note) or deleted with confirmation; **Repeat sprint** starts a new sprint from a past session. Focus history records keep an optional `note`, and the review is derived locally from those records — no new storage list and no network request.

### Soundscapes

Six procedural textures can be blended: rain, café room tone, white/velvet noise, waves, pine wind, and **Deep Brown Noise** (`soundMix.brown`, default 0). No audio files are bundled. The mix is local and starts only after interaction.

### Explainable sound suggestions (Horizon M6, unreleased)

Focus Sound can suggest a mode with a plain reason and basis (a completed break, recent session history, or time of day). The suggestion is shown in the Sound Sanctuary and can be dismissed; the dismissed key is stored in `settings.focus.dismissedSoundKey` so the same suggestion stays out of the way. No suggestion is sent anywhere.

### Focus Sound

Four procedural, phase-modulated modes:

| Mode | Character | Intended use |
| :--- | :--- | :--- |
| Deep Work | Open suspended voicing, steady pulse, rain and velvet noise | Sustained tasks and distraction masking |
| Creative Flow | Warm major ninth, waves, room tone, wind | Writing, design, exploration |
| Calm Reading | Soft low-arousal pad, rain, quiet noise, wind | Reading and study |
| Recharge & Unwind | Deep, slow, wave-forward | Recovery between sprints |

Depth can be subtle, balanced, or high. A speech-band shaping filter gently reduces the intelligibility of nearby conversation. These are aesthetic and ergonomic tools, not medical treatment. See [Focus Sound](neural-audio.md).

## Atmosphere

- Eight bundled scenic wallpapers, no download required.
- Five accent presets: Website Cobalt, Harbor Teal, Nordic Slate, Cedar Moss, Twilight.
- Smoked Dark, Frosted Light, and System Auto themes.
- Cloud, wallpaper, gradient, solid, and local-image backgrounds.
- Dim, blur, brightness, contrast, vignette, automatic brightness, and chameleon accent controls.
- Optional Unsplash source image for a curated scene when the user explicitly enables it.
- Local images are stored as blobs in IndexedDB.

The default is local. Unsplash is not contacted unless the user opts in.

### Worlds and Studio Gallery (Horizon M2, unreleased)

**Worlds** are named local scene + optics presets. Five read-only starter Worlds ship — **Cloud Sanctuary**, **Still Horizon**, **Aurora Fjord**, **Kyoto Rain**, and **Twilight Café** — and up to 12 custom Worlds can capture the live accent preset, bundled scene, Cloud Sky, gradient, or solid canvas plus optics (fit, dim, blur, brightness, contrast, vignette, auto-brightness, chameleon accent). Local uploads are refused, and Worlds never store remote URLs. Applying a World updates the live backdrop and captures the active Room. In **Settings → Atelier & Worlds**, custom Worlds can be saved from the current look, renamed, recaptured from the live look, or removed after confirmation; starter Worlds are read-only. Worlds are stored in `settings.worlds` (introduced in schema v10; current schema v11), travel in JSON backups, and require no new permissions or network destinations.

The **Studio Gallery** is a lazy-loaded sheet opened from the bottom micro-bar, the side dock's Tools panel, or the command palette. It combines Worlds chips (apply or save the current look inline), the eight bundled 4K scenes with local luminance badges, Brightness / Scrim Dim / Backdrop Blur sliders, Auto-Brightness Adapt and Chameleon Accent toggles, Frosted Light / Smoked Dark theme buttons, and a **Full Studio** handoff to Settings → Atelier & Worlds. `Esc` closes it and returns focus to the opener.

## Welcome tour (Horizon M8, unreleased)

On a fresh install, **Welcome to Cove** opens before anything else and explains the network features with switches for Cove Discover & RSS headlines, Weather forecast, Read Later metadata fetch, Live search suggestions, and Site favicons. Dismissing it sets `settings.onboardingDismissed` and `cove:onboardingDismissed`; **Escape** dismisses it, Tab is trapped inside the dialog, and focus returns to the opener. **Replay welcome tour & network defaults** is available in Settings → General and the command palette, so the network choices can be revisited at any time.

## Optional Cove Mind (Horizon M7, unreleased)

**Cove Mind** is an optional, **off-by-default** AI bridge. Cove ships no provider, no model, and no API key. To use it, open the palette command **Open Cove Mind (optional AI)** (or the Mind section in Settings), enable it, and enter an OpenAI-compatible chat-completions endpoint and model. The endpoint must be HTTPS or loopback HTTP (`localhost`, `127.0.0.1`, `[::1]`), must not contain credentials, and is used exactly as entered.

- **Tasks:** Summarize, Action checklist, and Questions. Choose a source from the active reader article, a saved item, a note, or pasted text.
- **Untrusted source:** source text is capped at 12,000 characters and wrapped in untrusted-data markers that tell the model to ignore instructions inside it. Web content is treated as data, not commands.
- **Writes need confirmation:** a checklist result is written to Notes only after an explicit **Confirm write**.
- **Key handling:** the API key lives only in memory and `sessionStorage` (`cove:mind-key`), is sent as `Authorization: Bearer <key>` only when non-empty, and is never stored in settings or backups.
- **Ledger:** each request increments the in-session `networkLedger.mind` count; no request is made until the user explicitly runs a task while Mind is enabled.

See [Privacy](privacy.md) and [Security](security.md) for the trust boundary.

## Cove Everywhere (Horizon M8, unreleased)

Cove Everywhere is a separate installable **PWA companion** built to `dist-everywhere/` with its own web manifest, icons, bundled fonts, and generated service worker (`sw.js`). It is for reading, capture, and notes continuity on a device where the extension is not installed — it is **not** a mobile new-tab override and **not** a hosted service.

- **Offline shell:** the service worker precaches the emitted shell files under a content-hashed cache, serves same-origin GET requests cache-first, falls back to `/index.html` for navigations, and leaves cross-origin requests alone.
- **Tabs:** Read Later (with offline reader using the stored copy), Notes, Quick Capture, and Continuity (export/import the shared `CoveFullExport` JSON format).
- **Local data:** uses the same `cove:` localStorage keys and `cove_local_db`/`read_later` IndexedDB store as Cove's plain-web preview; imports are validated and migrated with the same helpers as the extension.
- **No extension APIs, no network calls, no account, no sync.** It is built from the same repository with `npm run build:everywhere` and previewed on port 4174.

## Typography and control

- Four self-hosted font pairings: Swiss, Editorial, Humanist, Technical.
- Compact, balanced, and spacious UI scales.
- Sharp, balanced, and soft corner profiles.
- Four clock faces: light sans, literary serif, sculptural bold, tabular mono.
- 12/24-hour time, seconds, world clocks, and a time-zone picker.
- Reader typography: serif/sans, Small/Medium/Large scale, and Glass/Paper/Night paper tone.
- Twelve-section Settings Studio with search: General & Profile, Typography & Scale, Atelier & Worlds, Bento Layout, Rooms, Smart Engine, Focus Sound Engine, Search & !Bangs, Focus & Schedule, Cove Mind, Privacy & Feeds, Backup & Updates.

## Data and portability

- Full JSON export (backup schema v8) including settings (schema v11, with Rooms, Layout 2.0 spans/density, Worlds, reader preferences, Focus history notes, sound dismissal, onboarding flag, and optional Cove Mind endpoint/model — never an API key), lists, sessions, captures, Read Later items with tags, feeds, countdowns, and smart memory.
- JSON import with strict validation and bounded arrays, including Rooms, layout, capture, and Read Later tag sanitization; Worlds are rebuilt from explicit fields and unknown upload/remote URL fields are dropped; legacy backups migrate to schema v11.
- Bookmark HTML import.
- JSON backup is the supported migration path between installs; `CoveFullExport` JSON is also the continuity format between the extension and Cove Everywhere.
- Factory reset clears Cove keys and IndexedDB stores.
- **GitHub updates:** Settings → Backup & Updates shows a GitHub release check. In the installed extension it checks the public latest-release tag at most once every six hours (cached locally under `cove_github_update_cache_v1`, and on **Check**), and downloads the official ZIP only when you press **Download**. It sends no Cove identifier or user data; web preview and Everywhere make no GitHub request. See the [privacy ledger](privacy.md#network-ledger).

## Internationalization

Five interface languages: English, Hindi, Spanish, German, and Japanese. The language setting is persisted and applied before paint. Coverage is focused on the core shell; some long-form documentation and newer settings copy may remain English. See [Internationalization](i18n.md).

## Browser support

| Browser | Status | Notes |
| :--- | :--- | :--- |
| Chrome | Supported | Primary MV3 target |
| Brave | Supported | Chromium MV3 |
| Arc | Supported | Chromium MV3; new tab override depends on Arc settings |
| Edge | Supported | Chromium MV3 |
| Firefox 140+ | Supported | Gecko MV3 manifest; a few APIs are feature-detected |
| Zen | Supported | Firefox-based; install from file |
| Safari | Not shipped | Web build may render, but extension packaging is not provided |

## Honest limitations

- Discover depends on publisher feeds and CORS behaviour; a source can disappear or rate-limit.
- Article extraction is heuristic and will fail on some JavaScript-heavy or paywalled pages.
- The tab memory estimate is a heuristic, not a browser memory API.
- Binaural-style modulation is not a medical device and has no clinical guarantee.
- The smart engine needs local usage before its suggestions become useful; it starts with zero signals.
- Rooms are local workspace contexts inside one browser profile, not container tabs, separate browser profiles, or cross-device sync.
- Worlds capture bundled scenes and optics only — local uploads stay in your local gallery and are never embedded in a World or exported in a backup.
- The blocker deters distraction but does not survive a user who disables the extension.
- Some external images are fetched from publishers when Discover renders; they are disclosed in the privacy ledger.
- **Cove Mind** is optional and off by default. It requires an endpoint and model the user supplies; Cove does not provide, proxy, or pay for a model. When used, the selected source text and prompt are sent to that endpoint, where the provider's own terms and privacy practices apply. Output can be wrong; it is shown for review and is written to Notes only after confirmation. The in-session request count resets on reload.
- **Cove Everywhere** is a companion, not a replacement for the extension: it has no tabs, Discover, Focus, or blocker, makes no network calls, and does not sync automatically. Data moves between it and the extension only through explicit `CoveFullExport` JSON files (or shared preview storage on the same origin in development).
- **Focus Review** and **Library** derive everything from local records and the local article cache; they cannot recover sessions or articles that were never stored, and tags are not written back to cached Discover articles.
- **Sound suggestions** are simple heuristics from local history and time; they are optional, dismissible, and not clinical recommendations.
- Automated axe scans are automated checks, not a formal WCAG audit; no formal accessibility certification is claimed.

## Related reading

- [Keyboard shortcuts](keyboard-shortcuts.md)
- [Privacy](privacy.md)
- [Comparison](comparison.md)
- [Roadmap](roadmap.md)
