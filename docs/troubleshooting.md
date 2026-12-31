# Troubleshooting

Start with the release version and browser. Most install problems are caused by selecting the ZIP instead of the unzipped folder, or by another extension overriding the new tab.

## The extension will not load

**Chrome, Brave, Arc, Edge**

1. Unzip the Chrome MV3 archive into a permanent folder.
2. Confirm `manifest.json` is directly inside that folder, not one level deeper.
3. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.
4. If Chrome reports "Manifest file is missing or unreadable", you selected the ZIP or its parent folder.

**Firefox 140+ / Zen**

1. Open `about:debugging#/runtime/this-firefox`.
2. Choose **Load Temporary Add-on** and select `manifest.json` inside the unzipped Firefox package.
3. Temporary add-ons disappear when the browser closes. For a persistent install, use Firefox Developer Edition/Nightly and **Install Add-on From File**.

Cove 1.0.0 is manual install only and is not on the Chrome Web Store or Firefox Add-ons. Use the [website install wizard](https://devanimecx.github.io/cove/install/) or the official [GitHub Releases](https://github.com/DevAnimecx/cove/releases). Do not install a store listing claiming to be Cove.

## The new tab did not change

Another extension or a browser policy may own the new tab page. Disable other new tab extensions, then reload the extension. In Chromium, check the new tab override in the extension's details. In Firefox, check **Settings → Home → New tabs**.

## The Welcome to Cove tour keeps appearing

The tour opens on a fresh install until dismissed. Dismissing it (or pressing `Esc`) writes `settings.onboardingDismissed` and `cove:onboardingDismissed`; if extension or site storage is cleared or blocked, it can reappear. Replay it from **Settings → General → Replay welcome tour** or the palette command **Replay welcome tour & network defaults**.

## Cove Everywhere will not work offline

Cove Everywhere is a separate PWA built to `dist-everywhere/`, not part of the extension archive. Load `npm run preview:everywhere` at `http://127.0.0.1:4174` (or serve the built folder from a stable origin) once while online so its generated service worker can precache the shell. It uses its own origin storage and does not share or sync data with the extension. Clearing site data removes its local copy. It is an offline reading/capture companion, not a mobile new-tab override.

## Discover is empty or missing stories

- Open **Settings → Privacy & Feeds** and confirm Discover is enabled.
- Check the network. Discover needs publisher feeds or APIs on a cold cache; the last cached feed can still render offline.
- A single publisher can be down, rate-limited, or serving a changed feed. The rest of the feed should still load.
- Custom RSS feeds load after curated sources. A slow custom feed does not block the newsroom.
- If every source fails, check the browser console for CORS, DNS, or extension-permission errors and open an issue with the publisher and feed URL.

Discover is not a full-text archive and does not bypass paywalls.

## The reader cannot extract an article

Extraction is heuristic. JavaScript-heavy pages, login walls, consent walls, and paywalled content may fail. Cove keeps the publisher link available and does not attempt to defeat access controls. Try the original page, or save a different story.

## Weather is blank or stale

Weather uses Open-Meteo and is enabled by default. Confirm the feature is on in **Settings → General**, set a fixed city instead of browser geolocation, and check the network. The last response is cached for offline display; a stale card is expected without a connection.

## Search suggestions or favicons are missing

Autocomplete uses DuckDuckGo and favicons use public favicon services. Both are on by default and can be disabled in **Settings → Search**. If a network filter blocks those domains, suggestions and icons will be absent; search itself still works.

## There is no sound

- Audio starts only after a user interaction, by browser policy.
- Check the tab is not muted and the system output is correct.
- Try a different mode or one of the six textures (including Deep Brown Noise); some mixes are intentionally quiet. Sound suggestions never start audio on their own.
- Bluetooth devices and browser audio policies can add latency or drop the graph.
- The audio is an aesthetic tool, not a medical device. Stop if it is uncomfortable.

## The focus blocker is not blocking a site

- Confirm the domain is in the blocker list and the session/work-hours rule is active.
- Reload the page; existing requests may already be in flight.
- The five-minute pause and extension disable both bypass the block by design.
- The blocker is a friction tool, not parental control or a security boundary.

## Library is empty or missing an article

Library shows only local items: your Read Later queue plus Discover articles already cached in the browser's IndexedDB. It never fetches. If Discover is disabled or its cache was cleared, only saved Read Later items appear. Save a story or open it in the Cove News reader to cache it; clear the search and tag filters to see everything again. Saved Read Later items can carry optional tags.

## Cove Mind will not connect

- Confirm Cove Mind is enabled in **Settings → Cove Mind** and that an OpenAI-compatible endpoint and model are entered. No provider, model, or key ships with Cove.
- The endpoint must be HTTPS, or plain HTTP only for `localhost`, `127.0.0.1`, or `[::1]`, and must not contain credentials in the URL.
- The API key is kept in memory and `sessionStorage` only; it is cleared when the browser session ends and is never written to settings or backups.
- Check the provider's error message; network failures, bad keys, and non-chat-completions responses are reported in the dialog. Web content sent as a source is treated as untrusted data, so review every reply before pressing **Confirm write**.
- If you never enable it, Cove Mind makes no request.

## The update check or badge fails

In the installed extension, **Settings → Backup & Updates** checks the public latest GitHub release tag at most once every six hours and caches the result locally (`cove_github_update_cache_v1`). Web preview and Everywhere make no GitHub request. A failed check does not affect any feature; blocking `api.github.com` stops the request. Update badge failure can also mean your unpacked/manual copy is already ahead of, or matches, the latest tag. Press **Check** to retry.

## Importing a backup fails

Cove validates and bounds imports. A file can be rejected because it is not valid JSON, comes from an unsupported schema, or contains values outside the allowed ranges. The current backup format is schema v8 (settings v11); older supported backups migrate forward. Export a fresh backup from the same version, do not hand-edit the file, and avoid importing a backup from an unrelated extension. See [Data model](data-model.md#backup-format).

## The build fails

- Use Node.js `>=22.18.0`.
- Run `npm ci` from the repository root.
- If the install was interrupted, remove `node_modules` and run `npm ci` again.
- Ports `5173` (dev), `4173` (extension preview), and `4174` (Everywhere preview) must be free for their respective commands.
- A bundle budget failure is intentional. `npm run budget` enforces the split limits (140 KB initial new-tab path, 45 KB per lazy surface, 45 KB Everywhere entry, 10 KB background worker, 320 KB total runtime including Everywhere and `sw.js`) and prints each surface's size; do not raise a limit without documenting the trade-off.
- If Playwright reports an unexpected external host, a test or feature tried to reach a host outside the offline fixture allowlist. Fix the request or fixture rather than weakening the guard.

## Reporting a bug

Include the Cove version, browser and OS, steps to reproduce, expected and actual behavior, console errors with secrets removed, and whether the problem occurs on a clean profile. For a broken feed, include the publisher and feed URL. Never paste a full backup or browsing history into an issue.

Security issues go through [GitHub Security Advisories](https://github.com/DevAnimecx/cove/security/advisories/new), not a public issue.

## Related reading

- [FAQ](faq.md)
- [Features and limitations](features.md)
- [Privacy](privacy.md)
- [Contributing](contributing.md)
