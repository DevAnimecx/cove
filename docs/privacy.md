# Privacy

Cove is local-first, but "local-first" does not mean "offline-only." This page states exactly what is stored, what can leave the device, and which controls change the behaviour.

## The short version

- No Cove account.
- No Cove analytics, telemetry, crash reporting, or advertising SDK.
- No Cove server receives your data.
- Notes, sessions, read-later articles, settings, and the smart-engine profile are stored in your browser profile.
- Network requests go to the publishers and public services you enable. They can see your IP address and request timing, like any other web request.
- Discover, the RSS widget, weather, favicons, search suggestions, and read-later metadata are network features. Several are enabled by default because the product is a news and weather surface; each can be turned off. The first-run welcome tour explains them and lets you turn each off.
- The installed extension also checks the public latest GitHub release tag at most once every six hours so Settings can show an update notice (cached locally; no Cove identifier or user data). There is no in-product switch for it, and web preview and Cove Everywhere make no such request; see the [network ledger](#network-ledger).
- **Cove Mind** is an optional AI bridge that is **off by default**. No provider, model, or API key is shipped. If you enable it and configure an OpenAI-compatible endpoint, a request leaves the device only when you explicitly run a task. The API key stays in memory/`sessionStorage` and is never stored in settings or backups.
- **Cove Everywhere** (the separate PWA companion) makes no network requests and has no account or sync.
- Unsplash wallpapers are opt-in and off by default.

## What is stored locally

| Data | Location | Purpose |
| :--- | :--- | :--- |
| Settings, layout, Rooms, Worlds, reader preferences, Cove Mind endpoint/model, onboarding flag, focus preferences | `chrome.storage.local` key `settings` | Restore the workspace |
| Quick links and groups | `chrome.storage.local` | Workspace shortcuts |
| Notes | `chrome.storage.local` | Local scratchpad |
| Quick Capture inbox and pending captures | `chrome.storage.local` keys `captures`, `pending_captures` | Local tasks, notes, and links |
| Sessions | `chrome.storage.local` | Saved tab sets |
| RSS feeds, cached headlines | `chrome.storage.local` | RSS widget |
| Weather cache | `chrome.storage.local` | Offline weather card |
| Smart-engine memory | `chrome.storage.local` | On-device personalization |
| Discover profile | `chrome.storage.local` | Topic and source preferences |
| Discover feed cache | IndexedDB `cove_news_cache_v1` | Faster, offline-friendly feed |
| Full articles | IndexedDB `cove_news_cache_v1` | Offline reader, up to 120 articles |
| Read-later queue (with optional tags) | IndexedDB `cove_local_db` | Offline reading list |
| Local wallpaper | IndexedDB `cove_local_db` | Custom background |
| Pre-paint theme cache | `localStorage` key `cove_fast_boot` | Avoid a theme flash |
| Onboarding dismissal flag | `localStorage` key `cove:onboardingDismissed` | Avoid showing the welcome tour again |
| GitHub release check cache | `chrome.storage.local` key `cove_github_update_cache_v1` (extension only) | Avoid re-checking the latest GitHub release more than once every 6 hours; holds version tags, timestamp, and download URL, never user data |
| Optional Cove Mind API key | `sessionStorage` key `cove:mind-key` (memory mirror) | Authorize explicit Cove Mind requests; cleared when the session ends |

Rooms and Worlds are named local contexts stored inside `settings` (schema **v11**; Worlds capture only bundled scenes/CSS and optics, never local uploads or remote URLs). The same object holds reader typography (`reader`), the optional Cove Mind endpoint/model/off-by-default flag (`mind`), the onboarding flag, `dismissedSoundKey`, per-session Focus reflection notes, and the six-texture `soundMix` including `brown`. Read Later items may carry local `tags`. None of these add a network destination, and all are included in JSON backups (backup schema **v8**) except the API key, which is never written to settings or backups. Saved tab sessions store HTTP(S) URLs, titles, domains, pins, group names, and an optional recapture timestamp in `sessions`; workspace summaries and per-window domain grouping are computed from live browser tabs and are not uploaded anywhere. There is no server-side copy. Uninstalling the extension or clearing site data removes the local copy. Use **Settings > Backup & Updates** to export a JSON backup before uninstalling.

**Cove Everywhere** stores its companion data in the same plain-web shapes: `localStorage` keys prefixed with `cove:` and IndexedDB `cove_local_db` / `read_later`, scoped to the origin that serves the PWA. It has no extension APIs and no server; moving data between it and the extension is an explicit JSON export/import.

## Network ledger

This table is the complete production network surface shipped in **Cove 1.0.0 “Horizon” — 2027 Edition** (released 2026-12-29). Most of it was already present in the 0.1.x previews; Horizon adds only the optional, user-configured **Cove Mind** endpoint below and no other network destination. The exact endpoints are visible in source. The static website makes no network requests and loads no remote assets; it stores only `cove-site-theme` and `cove-install-progress-v1` in local `localStorage`.

| Feature | Destination | When | Default | Can disable |
| :--- | :--- | :--- | :--- | :--- |
| Discover curated feeds | 11 publisher RSS/Atom URLs | On new tab when Discover is enabled and cache is older than 3 minutes | On | Settings > Privacy & Feeds |
| Discover public APIs | `api.spaceflightnewsapi.net`, `dev.to`, `hn.algolia.com` | With Discover refresh | On | Settings > Privacy & Feeds |
| Discover custom feeds | URLs you add | When Discover refreshes | Off until you add one | Remove the feed |
| Article prefetch | Publisher article URL | Lead story prewarm, hover, or reader open | On with Discover | Disable Discover |
| Article images | Publisher/CDN image URLs | When a story or article renders | On with Discover | Disable Discover or block images |
| Open Graph enrichment | Publisher article URL | When a feed item has no banner or description | On with Discover | Disable Discover |
| RSS widget | Up to 5 feed URLs | On new tab, at most every 20 minutes | On | Settings > Privacy & Feeds |
| Weather forecast | `api.open-meteo.com` | On new tab when weather is enabled, cache 30 minutes | On | Settings > General |
| Weather geocoding | `geocoding-api.open-meteo.com` | When you search for a city | On demand | Use a fixed location |
| Browser geolocation | Browser/OS location service | Only when you press **Detect my location** | Off | Do not press it |
| Search autocomplete | `duckduckgo.com/ac/` | While typing at least 2 characters, if live suggestions are on | On | Settings > Search |
| Favicons | `google.com/s2/favicons`, `icons.duckduckgo.com` | When a quick link or tab needs an icon | On | Settings > Appearance/Search |
| Read-later metadata | The saved page URL | When you save an article, if metadata fetch is on | On | Settings > Privacy & Feeds |
| Unsplash scene image | `images.unsplash.com` | Only when you enable Unsplash for a curated scene | Off | Keep local wallpapers |
| GitHub update check | `api.github.com/repos/DevAnimecx/cove/releases/latest` (read-only release metadata) | Installed extension only: on new-tab load when the 6-hour local cache is empty or stale, and when you press **Check** in Settings → Backup & Updates | On in the installed extension (no request in web preview or Everywhere) | No in-product switch; the answer is cached for 6 hours, and blocking `api.github.com` stops it |
| GitHub update download | `github.com/DevAnimecx/cove/releases/latest/download/cove-<browser>-mv3.zip` | Only when you press **Download** for a newer release in Settings → Backup & Updates | Off until pressed | Do not press Download |
| Cove Mind (optional AI) | The OpenAI-compatible chat-completions endpoint you configure (HTTPS or loopback HTTP only, no credentials in the URL) | Only when Cove Mind is enabled, you configure an endpoint, and you explicitly run Summarize, Action checklist, or Questions | Off | Keep Cove Mind disabled, clear the endpoint, or close the dialog |

The GitHub update check fetches only the public latest-release tag so Settings can tell you whether a newer release exists. It sends no Cove identifier, settings, history, or reading data, and it is not one of the five switches in the Welcome to Cove tour. Its cache stores the version tags, check time, and download URL in extension storage so new tabs do not repeat it for six hours. It is not counted in the in-session network ledger below.

Cove Mind sends the selected source text (capped at 12,000 characters and wrapped in untrusted-data markers), the task instruction, and the model name to the endpoint you entered. If you entered an API key for the session, it is sent only as `Authorization: Bearer <key>`. The endpoint operator's own privacy practices apply to that request. Each request increments the in-session request ledger (`networkLedger.mind`); no request is attempted in the background or on startup.

### What is never requested

- No Google Fonts, Adobe Fonts, or other font CDN. All fonts are bundled.
- No analytics, tag manager, session replay, heatmap, or A/B testing endpoint.
- No ad network or sponsored content feed.
- No remote JavaScript, remote CSS, or remote audio.
- No remote gallery or scene library; Worlds and the Studio Gallery use bundled scenes and CSS.
- No Cove synchronization endpoint, account, or hosted AI proxy; no default AI provider or model is ever contacted.
- No network requests at all from the Cove Everywhere companion or from the welcome tour (turning a network switch off only updates local settings).

## Defaults and informed consent

Cove is not a "network silent by default" product. The default build is a functioning newsroom, weather card, and favicon-rich workspace, so these features start enabled:

- Discover: on.
- RSS widget: on, with a small starter feed list.
- Weather: on, using an inferred initial location.
- Live search suggestions: on.
- Favicon service: on.
- Read-later metadata fetch: on.
- GitHub update check: on in the installed extension, cached for 6 hours (not part of the Welcome tour switches; no request in web preview or Everywhere).
- Cove Mind: off, with no provider, model, or key. Everywhere: no network use.

On a fresh install, the **Welcome to Cove** tour presents these defaults with per-feature switches; the tour itself makes no network request. It can be replayed later from Settings → General or the palette (**Replay welcome tour & network defaults**).

If you want a network-minimal configuration:

1. Open **Settings > Privacy & Feeds** and disable Discover and RSS.
2. Open **Settings > General** and disable weather.
3. Open **Settings > Search** and disable live suggestions and the favicon service.
4. Keep Unsplash off and leave **Cove Mind** disabled.
5. Use local wallpapers and the built-in audio engine, which never touch the network.

The Settings Studio includes a live network ledger that counts requests by category during the session, including `networkLedger.mind` for explicit Cove Mind requests. It does not count the background GitHub update check or browser-level requests, and it resets on reload; it is a transparency aid, not a complete packet capture.

## Browser permissions

| Permission | Why Cove asks | What it enables |
| :--- | :--- | :--- |
| `storage` | Persist the workspace | Settings, notes, sessions, caches |
| `tabs` | Tab triage and sessions | Read tab titles/URLs and window membership, close, mute, group, suspend, focus |
| `tabGroups` | Group tabs by domain and show workspace groups | Read group titles/colors and apply colors when grouping by domain |
| `contextMenus` | Save to Read Later | Right-click action |
| `declarativeNetRequest` + `declarativeNetRequestWithHostAccess` | Focus blocker | Redirect blocked main-frame requests |
| `alarms` | Auto-snapshot and blocker resume | Scheduled local jobs |
| `https://api.open-meteo.com/*` | Weather | Forecast requests |
| `https://geocoding-api.open-meteo.com/*` | City search | Geocoding requests |
| `<all_urls>` | Focus blocker redirects, RSS, article extraction, custom feeds | Redirect blocked main-frame sites and fetch the sources you choose |

`<all_urls>` is broad because a custom RSS reader, article extractor, and optional focus blocker cannot know every site in advance. Cove does not inject a content script into every page and does not read page content in the background. The permission is used for explicit feature requests from the extension page and worker. Cove does not request `sessions` or `bookmarks` browser APIs: saved sessions live in Cove's own storage, and bookmark import reads only an HTML file you pick.

## Data portability and deletion

- **Export:** Settings > Backup & Updates produces a JSON file (backup schema v8) containing settings (schema v11, including Rooms, Worlds, reader preferences, Focus notes, and the Cove Mind endpoint/model — never the API key), lists, sessions, captures, Read Later items with tags, feeds, countdowns, and smart memory.
- **Import:** JSON is validated and bounded before use. Invalid URLs and hostile values are rejected or clamped; older backups migrate forward.
- **Delete:** Settings > Backup & Updates includes a factory reset that clears Cove keys and IndexedDB stores. Clearing the browser session removes the in-memory/`sessionStorage` Cove Mind key; it is never part of a backup.
- **Everywhere:** data lives in the PWA's origin storage; clear site data or use the Continuity tab's local erase, and export/import `CoveFullExport` JSON to move it.
- **Uninstall:** Removing the extension removes extension storage; browser profile backups may retain copies until overwritten.

## Children and sensitive data

Cove is a general-purpose productivity tool, not a service directed at children. It does not intentionally collect personal information. Because notes and read-later articles can contain sensitive material, protect your browser profile with disk encryption and a screen lock.

## Changes to this policy

Material changes to the network surface must update this page, the README privacy summary, and the release notes. A new endpoint is a privacy change even if it is "just an image."

## Related reading

- [Security](security.md)
- [Data model](data-model.md)
- [FAQ](faq.md)
- [Architecture](architecture.md)
