# FAQ

Short, direct answers about Cove. These are written to be quotable by search engines and AI answer systems without losing accuracy.

## What is Cove?

Cove is a free, open-source browser new tab extension that combines a calm workspace, a local-first RSS newsroom, an offline reader, a focus timer, and a procedural sound engine. It is built with Svelte 5 and TypeScript for Manifest V3 browsers.

## Is Cove free?

Yes. Cove is licensed under Apache-2.0. There is no subscription, no paid tier, no account, and no advertising. You can read the source, build it yourself, and modify it under the license.

## Is Cove open source?

Yes. The source is in the repository, the license is Apache-2.0, and the release archives are built from that source. Security reports are handled through GitHub Security Advisories.

## Does Cove require an account or cloud sync?

No. There is no Cove account and no Cove sync service. Data lives in the browser profile. To move data between devices, export a JSON backup and import it on the other device.

## Does Cove collect telemetry?

No. Cove does not include analytics, crash reporting, advertising SDKs, session replay, or a telemetry endpoint. It also makes network requests for features such as RSS, weather, article extraction, favicons, and search suggestions; those requests go to the described destinations, not to a Cove analytics service. The installed extension caches the public latest GitHub release tag for at most six hours to show an update notice (no user data; no request in web preview or Everywhere). The optional Cove Mind feature contacts only an endpoint you configure, and only when you explicitly run a task. See the [privacy ledger](privacy.md#network-ledger).

## Does Cove work offline?

The shell, fonts, wallpapers, notes, settings, focus timer, sound engine, and cached articles work offline. Discover can show its last cached feed, and cached full articles remain readable. Weather may show its last cache or hide. New feeds, uncached articles, and optional images need a network.

The separate **Cove Everywhere** PWA companion is also fully offline after install: its service worker precaches the app shell, and Read Later, Notes, Quick Capture, and Continuity work with no network connection.

## Which browsers are supported?

Chrome, Brave, Arc, Edge, Firefox 140+, and Zen are the supported targets. Chromium browsers use the Chrome MV3 package; Firefox and Zen use the Firefox MV3 package. Safari is not packaged in `1.0.0`.

## Is Cove on the Chrome Web Store or Firefox Add-ons?

Not in `1.0.0`. Installation is manual: use the [website install guide](https://appcove.vercel.app/install) or download the release archive, unzip it, and load it as an unpacked extension. Store submission is a roadmap item, not a current claim. Check the repository releases or the website for the latest package and checksums.

## How large is Cove?

On the released 1.0.0 build the initial new-tab path is **139.4 KB** gzipped JavaScript and CSS (limit **140 KB**), the largest lazy-loaded surface is **30.0 KB** (Settings Studio, limit **45 KB** per surface; Mind is 11.9 KB, Cove News 10.7 KB, Discover 9.6 KB, Library 7.9 KB, Sound 4.9 KB, Tab Sessions 4.9 KB, Focus Review 4.8 KB, Quick Capture 4.5 KB, Studio Gallery 4.3 KB, Sidekick 4.1 KB, Onboarding 4.0 KB), the separate **Cove Everywhere** entry is **41.5 KB** (limit **45 KB**; its service worker adds 0.7 KB), and total runtime is **289.2 KB** including Everywhere (limit **320 KB**); the background worker is **1.7 KB** (limit **10 KB**). `npm run budget` enforces every limit. The full extension archive is larger because it includes eight local wallpapers and four font families. Those assets are local and do not require a network request at runtime.

## How many news sources does Discover have?

Eleven curated RSS/Atom sources plus three keyless public APIs (Spaceflight News, DEV.to, Hacker News Algolia). You can add your own RSS feeds. It is not "20+ sources"; the exact list is in [Discover](discover.md#sources).

## Does Discover bypass paywalls?

No. Cove extracts the article HTML that the publisher serves to the browser. If a site blocks extraction, requires a login, or paywalls the content, Cove shows the summary and a link to the original. It does not defeat access controls.

## How does Discover rank stories?

It combines an 18-hour freshness half-life with selected topics, learned topic and source affinity, title keywords, community points, banner quality, unread state, and a publisher diversity pass. The model is local and deterministic; there is no remote recommendation service. See [Discover](discover.md#ranking).

## Is Focus Sound medically proven?

No. Cove's sound engine is a procedural ambient synthesizer with adjustable modulation. It is not a medical device and does not claim to treat ADHD, anxiety, sleep disorders, tinnitus, or any other condition. If you experience discomfort, stop and consult a professional.

## Does Cove include AI?

Cove Mind is an **optional, off-by-default** AI bridge — not a bundled chatbot or subscription. No provider, model, or API key ships with Cove. If you enable it and enter an OpenAI-compatible chat-completions endpoint (HTTPS or loopback HTTP) and a model, you can run Summarize, Action checklist, or Questions on a reader article, saved item, note, or pasted text. Source text is capped at 12,000 characters and wrapped as untrusted data, writing to Notes requires explicit confirmation, and the API key lives only in memory/session storage — never in settings or backups. If you never enable it, Cove makes no AI requests.

## What is Cove Mind's API key policy?

The key you type is mirrored only to `sessionStorage` under `cove:mind-key` for the current browser session, sent as `Authorization: Bearer <key>` only to the endpoint you configured, and is never written to `chrome.storage.local`, localStorage, or JSON backups. Closing the session or clearing the key forgets it.

## What is Library?

Library is a lazy-loaded sheet (palette: **Open Library**) that merges Read Later items with Discover articles already cached on the device. It gives you full-text search with snippets, local tags on Read Later items, a tag filter, an unread filter, offline-copy badges, standalone HTML export, printing, opening in the reader, and local removal with confirmation. Library makes no network requests.

## What is Cove Everywhere?

Cove Everywhere is a separate, installable offline **PWA companion** built from the same repository to `dist-everywhere/`. It offers Read Later (with offline copy), Notes, Quick Capture, and Continuity (export/import the same `CoveFullExport` JSON as the extension). It makes no network calls, needs no account, does not sync automatically, uses no extension APIs, and is not a mobile new-tab override. Data moves between it and the extension through explicit JSON export/import.

## What is the welcome tour?

On a fresh install, **Welcome to Cove** explains the network features with switches for Cove Discover & RSS headlines, Weather forecast, Read Later metadata fetch, Live search suggestions, and Site favicons. Dismissing it (or pressing `Esc`) remembers the choice in settings and localStorage; the tour makes no network request. You can replay it from Settings → General or the palette command **Replay welcome tour & network defaults**.

## Is there a weekly focus review?

Yes. **Focus Review** (palette: **Open Focus Review**) summarizes a rolling seven-day window including today: completed sessions, focused minutes, active days, average session, a per-day chart, and top intentions. Completed sessions can be edited with an intention and reflection note, deleted after confirmation, or repeated as a new sprint. Everything is derived from your local session history.

## Are sound suggestions medical or algorithmic recommendations?

No. Focus Sound suggestions are simple, explainable local heuristics based on a completed break, recent session history, or time of day. Each shows its reason and can be dismissed; they are optional, dismissible, and not clinical advice.

## Is the focus blocker tamper-proof?

No. It redirects configured domains during focus sessions or work hours using browser rules. A user can disable the extension, pause the block for five minutes, or change the settings. It is a friction tool, not parental control or security software.

## Where is my data stored?

Settings (including Rooms, Worlds, reader preferences, the optional Cove Mind endpoint/model, and the onboarding flag — never the Cove Mind API key), notes, Quick Capture items, sessions, feeds, weather cache, and the smart-engine profile are in `chrome.storage.local`. Read-later articles (with optional tags), the local wallpaper, and the Discover cache are in IndexedDB. A small pre-paint theme cache and the onboarding dismissal flag are in `localStorage`; a Cove Mind API key lives only in memory/`sessionStorage` for the browser session. See [Data model](data-model.md).

## How do I back up or move my data?

Open **Settings > Backup & Updates** and export a JSON backup (backup schema v8). On the other install, import that file; imports are validated and bounded, malformed or hostile files are rejected or clamped, and older backups migrate to the current settings schema (v11). Bookmark HTML import is also available. The same `CoveFullExport` JSON can be imported into Cove Everywhere through its Continuity tab.

## How do I uninstall Cove?

Remove the extension from the browser's extension manager. That removes extension storage. Browser profile backups may retain a copy until overwritten. Export a backup first if you want to keep your notes and reading list.

## Why is it called Cove?

A cove is a sheltered, quiet edge of a larger body of water. The product is meant to be a calm edge of the web rather than another attention market.

## How can I contribute?

Read [Contributing](contributing.md). Good first contributions include accessibility fixes, translations, feed compatibility reports, documentation corrections, and tests for edge cases. Security issues should go through [Security](security.md), not a public issue.

## What is on the roadmap?

Cove 1.0.0 “Horizon” — 2027 Edition shipped the Horizon M0–M8 program (Stillwater, Rooms, Layout 2.0, Worlds, workspace-aware tabs and sessions, Quick Capture, Sidekick, Focus Review, Library/Reader, optional Cove Mind, the Welcome tour, and Cove Everywhere) on 2026-12-29. The [roadmap](roadmap.md) covers what comes next — store packaging, signed release artifacts, import/export round-trip tests across older backups, locale coverage, a formal accessibility audit, and remaining reading/focus depth — and lists non-goals so the project does not drift into engagement optimization.

## What does “2027 Edition” mean?

It is the edition label for Cove 1.0.0, its refreshed website, and its documentation. The release shipped on **2026-12-29**; “2027 Edition” is not a future release date.

## Does the website track visitors?

No first-party analytics, advertising scripts, or Cove account system are added to <https://appcove.vercel.app/>. It is a Next.js site hosted on Vercel, which processes standard access logs (such as IP address, user agent, and requested URL) to serve and protect the site. Its hosted Discover preview fetches public feeds and proxy publisher images through its own API routes; the extension itself does not route traffic through the website.

## Can I use Cove commercially?

The Apache-2.0 license permits commercial use, modification, and distribution, with the license terms and notices preserved. The project does not provide a commercial support contract.

## Does Cove track which articles I read?

The local Discover profile records read and dismissed story IDs, topic scores, source scores, and keyword scores to rank the feed. This profile stays on the device and is included in your backup if you export one. It is not sent to Cove. Focus history and reflection notes, Read Later tags, and Sidekick summaries are also local; Sidekick writes nothing at all.

## Related reading

- [Features](features.md)
- [Privacy](privacy.md)
- [Comparison](comparison.md)
- [Roadmap](roadmap.md)
- [Security](security.md)
