# Data model

Cove keeps state in three places: a synchronous boot cache, extension key-value storage, and IndexedDB. This page documents the shapes, keys, and migration rules.

## Storage map

| Store | Name | Contents |
| :--- | :--- | :--- |
| `localStorage` | `cove_fast_boot` | theme, preset, font pair, UI scale, corners, language |
| `localStorage` | `cove:onboardingDismissed` | welcome-tour dismissal flag (`"true"`), shared with the Everywhere companion and web preview |
| `sessionStorage` | `cove:mind-key` | optional user-entered Cove Mind API key, session only — never written to settings, backups, or extension storage |
| `chrome.storage.local` | `settings` | `CoveSettings` |
| `chrome.storage.local` | `smartMemory` | `SmartEngineMemory` |
| `chrome.storage.local` | `quickLinkGroups` | `QuickLinkGroup[]` |
| `chrome.storage.local` | `quickLinks` | `QuickLinkItem[]` |
| `chrome.storage.local` | `notes` | `NoteItem[]` |
| `chrome.storage.local` | `sessions` | `TabSession[]` |
| `chrome.storage.local` | `rssFeeds` | `RssFeedSource[]` |
| `chrome.storage.local` | `rssCache` | `RssEntry[]` |
| `chrome.storage.local` | `rssFetchedAt` | timestamp |
| `chrome.storage.local` | `countdowns` | `CountdownItem[]` |
| `chrome.storage.local` | `captures` | `CaptureItem[]` (Quick Capture inbox) |
| `chrome.storage.local` | `pending_captures` | context-menu captures queued by the background worker and drained on init |
| `chrome.storage.local` | `weatherCache` | `WeatherCache` |
| `chrome.storage.local` | `cove_github_update_cache_v1` | last GitHub latest-release check (version tags, timestamp, download URL; extension only, 6-hour cache) |
| `chrome.storage.local` | `discoverProfile` | `DiscoverInterestProfile` |
| `chrome.storage.local` | `discoverCache` | legacy feed cache |
| `chrome.storage.local` | `pending_read_later` | items queued by the worker |
| `chrome.storage.local` | `blocker_state` | domains and active flag |
| `chrome.storage.local` | `tab_last_active` | tab id to timestamp map |
| IndexedDB | `cove_local_db` / `read_later` | `ReadLaterItem[]` |
| IndexedDB | `cove_local_db` / `blobs` | local wallpaper data URL |
| IndexedDB | `cove_news_cache_v1` / `feed_cache` | feed snapshot |
| IndexedDB | `cove_news_cache_v1` / `article_cache` | full articles with a `cachedAt` index |

In a plain web preview, `src/lib/storage.ts` uses `localStorage` keys prefixed with `cove:` instead of `chrome.storage.local` (for example `cove:sessions` and the standalone workspace stream `cove:cove_real_workspace_tabs`). IndexedDB names are unchanged.

## Settings

`CoveSettings` is the root object (schema version **11**). Its major groups are:

- identity and shell: user name, language, theme, preset, layout mode (including `stillwater`), clock style, `onboardingDismissed`
- typography: font pair, UI scale, corner style
- reader: `fontMode` (`serif`/`sans`), `fontScale` (`sm`/`md`/`lg`), `paperTone` (`glass`/`paper`/`night`)
- mind: optional Cove Mind configuration — `enabled` (default `false`), `endpoint` (HTTPS or loopback HTTP, no credentials), `model`. The API key is not part of settings.
- layout: grid columns/rows, global `layoutDensity` (`airy`/`balanced`/`compact`), widget configs (including `colSpan` 1–6, `rowSpan` 1–3, optional per-widget `density`), quick-link columns/tile size
- rooms: `activeRoomId` and `rooms[]`; each Room stores its name, visible widget map, quick-link group ids, atmosphere (preset, background type, scene index, gradient id, solid colour), and sound mix/mode. `soundMix` includes the six textures `waves`, `rain`, `cafe`, `whitenoise`, `wind`, and `brown` (Deep Brown Noise, default 0).
- worlds: `worlds[]`; five built-in starter Worlds (`builtIn: true`, read-only) plus up to 12 custom Worlds (`builtIn: false`). Each stores `id`, `name`, `subtitle`, `preset` (accent preset), and a bounded `background` object with `type` (`cloud`/`wallpaper`/`gradient`/`solid`), `solidColor`, `gradientId`, `curatedIndex`, `fit`, `dim`, `blur`, `brightness`, `contrast`, `vignette`, `autoBrightness`, and `chameleonAccent`. Worlds never store local-upload blobs or remote URLs; unknown fields are dropped on import.
- search: engines, split search, live suggestions, instant answers
- network features: RSS, Discover, favicons, read-later metadata (each with a settings control)
- atmosphere: background type, fit, dim, blur, brightness, contrast, vignette, chameleon accent, Unsplash opt-in
- time awareness: work hours, work days, mode override
- smart engine: autonomy mode, whisper mode, individual automation toggles
- weather: enabled by default, city, coordinates, unit
- focus: durations, intention, blocked domains, sound mix, neural mode, depth, speech shield, `dismissedSoundKey` (the last dismissed Focus Sound suggestion), history, streak. Each `FocusSessionRecord` may carry an optional reflection `note`.
- widgets: type, size, visibility, order, pin, iframe URL/title

Defaults live in `createDefaultSettings()` (including three starter Rooms: Plan, Read, Write and five starter Worlds: Cloud Sanctuary, Still Horizon, Aurora Fjord, Kyoto Rain, Twilight Café) and are covered by `tests/defaults.test.mjs` and `tests/worlds.test.mjs`. Migration tests cover v4–v7, v8 → v9 (existing settings keep theme/preset/background and gain starter Rooms), v9 → v10 (existing settings gain starter Worlds), v10 → v11 (existing settings gain reader defaults, a disabled Cove Mind block, six-texture sound mixes with `brown: 0`, and `onboardingDismissed: false`), and v9/v10/v11 custom Rooms, Layout 2.0, custom Worlds, and Read Later tags preservation.

## Read Later tags

`ReadLaterItem.tags` is an optional `string[]`. Tags are trimmed, lowercased to at most 40 characters each, deduplicated, capped at 20 per item, and omitted when the list is empty. They are edited in the Library, filtered in the Library, included in `CoveFullExport` backups (schema v8), and sanitized on import. Discover articles cached in `cove_news_cache_v1` are not modified by tagging; the Library merges tags onto the matching Read Later entry.

## Focus history

`FocusSessionRecord` entries in `settings.focus.history` carry schedule/elapsed timestamps, mode, intended duration, completion state, and an optional `note` for post-session reflection. Focus Review (`summarizeFocusWeek`) derives its rolling seven-day summary at runtime from these records; nothing extra is persisted for the review, and sessions without a recorded intention are labelled **Deep Work**. A focus session note is stored in the record and travels in backups with `settings`.

## Cove Mind state

Cove Mind is optional and off by default. Settings store only `enabled`, `endpoint`, and `model`. The API key, when entered, is kept in memory and mirrored to `sessionStorage` key `cove:mind-key` for the browser session; it is never written to `chrome.storage.local`, `cove:` localStorage keys, or JSON backups. `networkLedger.mind` counts requests made in the current page session and resets on reload. Source text is capped at 12,000 characters and wrapped in untrusted-data markers before any request; responses are shown in the modal and written to Notes only after explicit confirmation.

## Everywhere storage continuity

Cove Everywhere (`dist-everywhere/`) is a standalone PWA companion with no extension APIs. It reads and writes the same plain-web storage shapes as the preview build: `localStorage` keys prefixed with `cove:` (for example `cove:settings`, `cove:notes`, `cove:captures`, `cove:readLater`, `cove:onboardingDismissed`) and IndexedDB `cove_local_db` / `read_later` for the Read Later queue. Continuity with the extension uses the shared `CoveFullExport` JSON format (backup schema v8, with `settings`, `notes`, `captures`, `readLater`, and the other lists); Everywhere validates and sanitizes imports with the same helpers as the extension and imports legacy versions through the same migration path. It performs no network calls and has no account, sync, or server component.

## Workspace and sessions

`BrowserTabItem` describes a live browser tab (extension) or a local workspace-stream entry (web preview). Tab-group awareness adds optional `groupId` (numeric group id ≥ 0), `groupTitle`, `groupColor` (one of `grey`, `blue`, `red`, `yellow`, `green`, `pink`, `purple`, `cyan`, `orange`), and `inCurrentWindow`. A missing `inCurrentWindow` is treated as the current window by session snapshots. Workspace summaries count live tabs, windows, named/colored groups, pinned tabs, audible/muted tabs, and discarded tabs; they are derived at runtime and not persisted.

`TabSession` is stored in the `sessions` list (capped at 200):

- `id`, `name` (120 characters after whitespace collapse), `createdAt`, `context` (`work`, `personal`, or `both`), optional `isAutoSnapshot`, and optional `updatedAt` (finite timestamp stamped when a session is recaptured from the current window).
- `tabs`: up to 100 `TabSessionItem` entries with `url` (credential-free HTTP(S), max 2048 characters), `title` (300), `domain` (253), optional `groupName` (80 characters after whitespace collapse), and optional boolean `pinned`.

Import sanitization (`sanitizeSessions`) enforces these bounds, keeps only HTTP(S) URLs, preserves booleans for `pinned`, preserves a finite numeric `updatedAt`, collapses internal whitespace in `groupName`, and drops duplicate ids. Restore plans (`buildSessionRestorePlan`, `matchRestoredTabIds`) are derived at runtime and not persisted. Pasting URLs (`parseSessionUrls`) accepts one link per line, adds `https://` to bare hosts, refuses other schemes and embedded credentials, deduplicates, and caps at 100 items.

## Quick Capture inbox

`CaptureItem` entries live in the `captures` list (capped at 500) and are also included in JSON backups:

- `id`: unique bounded string.
- `kind`: `task`, `note`, or `link`.
- `text`: trimmed plain text, at most 2000 characters; for links, the display label or the URL when unlabelled.
- `url`: required for `link` items; a credential-free `http(s)` URL. Dropped for tasks and notes.
- `done`: optional boolean, kept only for `task` items.
- `createdAt`: finite timestamp.

Parsing (`parseCaptureInput`, `findCaptureLink`, `normalizeCaptureUrl`) is pure and offline: bare hosts become `https://`, non-http(s) schemes and embedded credentials are refused, and labelled links keep their label. Import sanitization (`sanitizeCaptures`) enforces the bounds, drops invalid link rows, strips `done` from non-task kinds, and removes duplicate ids. Pending context-menu captures queue in `pending_captures` (capped at 200) and are sanitized and merged into `captures` when the new tab initializes in the extension.

## Smart memory

`SmartEngineMemory` is a versioned object:

- `version`: currently 4
- signal counters: `totalSignals`, hourly arrays, weekly heatmap
- affinity maps: links, domains, engines, widgets, sounds, neural modes, scenes
- workflow matrices: `transitionMatrix` (first-order), `biTransitionMatrix` (second-order)
- labels: `nodeLabels` for human-readable chains
- feedback: `categoryAffinity`, dismissals, accepted/dismissed counts
- autopilot: `autopilotLog`
- recency: `lastDecayAt`, `lastUpdatedAt`

The engine starts at zero signals. There are no seeded weights. `upgradeSmartMemory()` fills missing fields when an older backup is imported.

## Discover profile

`DiscoverInterestProfile` stores:

- selected topics,
- topic scores,
- source scores,
- keyword scores,
- muted keywords,
- dismissed and read story IDs,
- total interactions.

It is local only and is included in the backup because it affects what the user sees.

## Feed cache

`cove_news_cache_v1` stores:

- `feed_cache/primary_feed`: `{ fetchedAt, stories }`, capped at 90 stories when saved.
- `article_cache`: keyed by normalized URL, with `cachedAt` for LRU eviction, capped at 120 articles.

`normalizeStoryKey` strips the fragment. Feed stories use `buildStoryId` so that two URLs from the same publisher cannot collide after truncation. Legacy cached IDs are repaired on hydration.

## Backup format

A JSON export has this shape:

```json
{
  "exportedAt": "2026-10-27T12:00:00.000Z",
  "app": "Cove",
  "version": 8,
  "settings": {},
  "smartMemory": {},
  "quickLinkGroups": [],
  "quickLinks": [],
  "notes": [],
  "sessions": [],
  "captures": [],
  "readLater": [],
  "rssFeeds": [],
  "countdowns": []
}
```

`version` is the backup schema version, not the extension version. Settings schema version 11 and backup schema version 8 are independent; Rooms, Layout 2.0, Worlds, reader preferences, Focus history notes, `dismissedSoundKey`, and `onboardingDismissed` travel inside `settings`; session `groupName`, `pinned`, and `updatedAt` fields travel inside `sessions`; optional Read Later `tags` travel inside `readLater`; and Quick Capture items travel in the optional `captures` array. Backup v8 adds Read Later tags and v11 settings defaults; older backups (v7, v6, and earlier accepted versions) import cleanly with empty tags, an empty inbox, and migrated settings. The importer accepts files up to 25 MB and requires `app: "Cove"` and a `settings` object.

### Import rules

`src/lib/validation.ts` enforces:

- input must be a plain object,
- strings are trimmed and length-bounded,
- numbers must be finite and are clamped,
- enums must match known values,
- arrays are bounded,
- URLs must be credential-free HTTP(S),
- image values must be a bounded image data URL or HTTPS URL,
- Worlds are rebuilt from explicit fields; local-upload blobs and remote URL fields are dropped,
- sessions are bounded and rebuilt with HTTP(S)-only links, collapsed group names, and preserved pins/`updatedAt`,
- captures are bounded to 500, require non-empty text, keep `http(s)` URLs only for links, keep `done` only on tasks, and drop duplicate ids,
- Read Later tags are optional `string[]` (max 20, lowercased/trimmed, max 40 characters, deduped, dropped when empty),
- Cove Mind settings keep only a boolean, a valid HTTPS/loopback HTTP endpoint without credentials, and a bounded model name; API keys are never read from or written to backups,
- longer lists (`focus.history`, `readLater`, `notes`, `sessions`) are sanitized with the same bounded fields as storage,
- settings are rebuilt over safe defaults rather than trusted wholesale,
- imported objects are not mutated and prototypes are not polluted.

If a value is invalid, it falls back rather than crashing the import. The importer reports success or failure in the UI.

## Migration rules

1. Never change a storage key without a migration path.
2. Add new fields with a default in `createDefaultSettings()`.
3. Bump the smart memory version when its shape changes and update `upgradeSmartMemory()`.
4. Bump the backup schema version when the export shape changes.
5. Keep old backups importable for at least one minor release.
6. Add a test for the migration path.
7. Document the change in the changelog.

## Deletion

Factory reset clears Cove keys and both IndexedDB databases. Uninstalling the extension removes extension storage; browser profile backups may retain copies until overwritten.

## Related reading

- [Architecture](architecture.md)
- [Privacy](privacy.md)
- [Discover](discover.md)
- [Smart engine](smart-engine.md)
- [Security](security.md)
