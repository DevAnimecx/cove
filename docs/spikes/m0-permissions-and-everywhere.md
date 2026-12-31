# M0 spike: permission audit and Everywhere (PWA) feasibility

Status: complete for M0; the **Everywhere** phase shipped in Horizon M8. The M0 findings below are preserved as written, with the shipped outcome summarized at the end. The permission list is unchanged from M0 (still the seven `permissions` entries plus the three host permissions), and no Everywhere UI ships inside the extension archive.

## 1. Permission audit

Every permission in `public/manifest.json` and `manifest.firefox.json` was checked against actual calls in `src/`.

| Permission | Used in source | Decision |
| :--- | :--- | :--- |
| `storage` | `chrome.storage.local` through `src/lib/storage.ts` and `src/background/index.ts` | Keep |
| `tabs` | Tab triage, tab sessions, background activity and command handlers (`src/lib/browser.ts`, `src/background/index.ts`, `src/lib/state.svelte.ts`) | Keep |
| `tabGroups` | Grouping tabs by domain (`src/lib/browser.ts`) | Keep |
| `contextMenus` | "Save to Cove Read Later" (`src/background/index.ts`) | Keep |
| `declarativeNetRequest` + `declarativeNetRequestWithHostAccess` | Focus blocker redirect rules (`src/background/index.ts`) | Keep - redirect rules require host access |
| `alarms` | Auto-snapshot every 15 minutes and five-minute blocker resume (`src/background/index.ts`) | Keep |
| `sessions` | No `chrome.sessions` call exists. Saved sessions are plain objects in Cove storage. | **Removed** |
| `bookmarks` | No `chrome.bookmarks` call exists. Bookmark import parses a user-picked Netscape HTML file. | **Removed** |

### Host permissions

- `https://api.open-meteo.com/*` - weather forecast fetch.
- `https://geocoding-api.open-meteo.com/*` - manual city search.
- `<all_urls>` - still needed for three explicit features: Focus blocker redirects, RSS/Atom feeds the user chooses, and article extraction when running as an installed extension.

`tests/core.test.mjs` now pins the exact permission list and asserts Chrome and Firefox manifests request the same permissions and host permissions. Removing `<all_urls>` is **not** done in M0 because it would break the blocker and arbitrary feed/article fetches unless those flows move to runtime `chrome.permissions.request()` prompts. That narrower consent model is a candidate for the platform pass and the Everywhere phase, where each surface can ask for host access only when the user turns it on.

### Honest claims

`docs/privacy.md`, `docs/security.md`, `docs/architecture.md`, and the README no longer claim Cove reads `chrome.bookmarks` or `chrome.sessions`. The browser E2E harness (`e2e/support.ts`) also records every non-local host and fails a test if the app contacts a host outside the documented allowlist.

## 2. Everywhere (installable PWA companion) feasibility

Approved direction: Everywhere is an installable companion for reading, capture, and continuity - **not** a mobile new-tab override and not a Cove-hosted service.

### What works

- **Installable standalone shell.** A web app manifest plus icons lets Chromium and Safari install the built SPA as a standalone window. It can reuse the same Svelte build output.
- **Offline shell.** A small service worker precaching the built entry assets would cover first paint offline. The measured first-load path at M0 was ~124 KB gzipped (`npm run budget`; the M8 extension build measures 139.4 KB initial plus a 41.5 KB Everywhere entry), so a few KB of worker code fits comfortably inside the 320 KB total runtime budget.
- **Same local model.** Settings, read-later, notes, and caches continue to use localStorage/IndexedDB in the browser origin. No account is required.
- **Explicit continuity.** Backup export/import already exists. A future Everywhere bridge can stay user-controlled (file export/import, or an optional local-network/WebDAV endpoint the user owns).

### What does not work (and should be stated plainly)

- **No new-tab override.** Mobile browsers do not let a PWA replace the new-tab page; Everywhere is a place you open, not a hijacked start screen. On desktop the extension remains the new-tab experience.
- **Separate storage origin.** A PWA origin does not share `chrome.storage.local` or IndexedDB with the extension. Automatic sync would need either a Cove server (rejected) or an explicit user-mediated exchange.
- **No browser extension APIs.** A PWA cannot run `declarativeNetRequest` site blocking, read open tabs, or group tabs. Everywhere scope is reading, capture, notes, and Studio surfaces only.
- **Platform limits.** iOS may evict unused web storage and requires Add to Home Screen; background sync is unreliable. Android installability works through Chromium, while Play Store distribution would require a Trusted Web Activity or wrapper.
- **No push notifications or engagement loops.** No push service, streak reminders, or telemetry belong in Everywhere.

### Recommendation for the Everywhere phase

1. Build Everywhere as an installable standalone target from the same source, gated behind its own build entry and `everywhere.webmanifest`, not shipped inside the browser extension archives.
2. Start with one clear job: local reading, notes, and Quick Capture with explicit JSON/import-export continuity to the extension.
3. Keep host permissions out of scope. No blocker, no tab APIs, no account, no sync backend.
4. Add an installable-asset test and an offline-shell Playwright check to the harness when the target exists.

### Outcome (Horizon M8)

- Everywhere is a separate Vite build (`vite.everywhere.config.ts`) emitted to `dist-everywhere/`, never into the extension `dist/` or release archives. The extension's `contextMenus` permission gained only a second local menu item (**Capture to Cove**); no new permission was added.
- The companion ships `everywhere/index.html`, `everywhere/public/everywhere.webmanifest` (standalone, 192/512 icons generated by `scripts/generate-icons.py`), bundled self-hosted fonts, and a generated `sw.js` (cache `cove-everywhere-<hash>`, **0.7 KB**, 10 precache entries). The service worker activates immediately, removes old Cove caches, falls back to `/index.html` for navigations, serves same-origin GET requests cache-first, and leaves cross-origin requests untouched.
- Tabs are **Read Later** (with offline reader), **Notes**, **Quick Capture**, and **Continuity**. The store reuses the same `cove:` localStorage keys and `cove_local_db`/`read_later` IndexedDB store as the web preview; Continuity exports/imports the shared `CoveFullExport` JSON (backup schema v8) through the shared validators and migrations in `src/lib/everywhere.ts`.
- No network calls, account, automatic sync, or extension APIs are used. `tests/core.test.mjs` verifies the separation and service-worker contract; `tests/everywhere.test.mjs` covers import/export; `e2e/everywhere.spec.ts` (5 tests, preview on port 4174) covers the service-worker shell, offline reload, local tabs, continuity, and axe. The Everywhere entry measures **41.5 KB** (45 KB budget) and its runtime counts toward the 320 KB total.
