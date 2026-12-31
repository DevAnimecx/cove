# Repository metadata

Copy-paste values for GitHub. Keep them aligned with the release; do not add a store badge or award that does not exist.

## About

GitHub's About field should be one clear sentence or two. Recommended:

```text
Calm, local-first Manifest V3 new tab: 11 curated feeds + 3 keyless APIs, offline reader with Library and tags, Rooms, Stillwater, Worlds, workspace-aware tabs and sessions, Quick Capture, Sidekick, Focus Review, optional off-by-default Cove Mind, and procedural focus audio. Cove 1.0.0 “Horizon” — 2027 Edition: 139.4 KB initial path / 289.2 KB total runtime gzipped, zero telemetry, no account. Apache-2.0.
```

Shorter alternative:

```text
A calm, local-first new tab with curated reading, offline articles, and focus tools. No account, no analytics, no Cove server. Apache-2.0.
```

## Website

The project website is the separate `cove-landing` Next.js app, deployed on Vercel:

```text
https://appcove.vercel.app/
```

Set GitHub's **Website** field to that URL. The old GitHub Pages site (`https://devanimecx.github.io/cove/`) has been removed. Install links should use `https://appcove.vercel.app/install` or the [latest GitHub release](https://github.com/DevAnimecx/cove/releases/latest). Website source lives in the separate `cove-landing` project, not in this repository.

## Topics

GitHub allows up to 20 topics. Recommended set:

```text
browser-extension
new-tab
chrome-extension
firefox-addon
manifest-v3
svelte
typescript
rss-reader
local-first
privacy
focus-timer
pomodoro
web-audio
indexeddb
productivity
momentum-alternative
zen-browser
brave-browser
offline-reader
reader-mode
```

Remove or replace topics that do not describe the shipped product. Do not add `ai` as a headline topic: the Smart Engine is on-device heuristics, and Cove Mind is an optional, off-by-default bridge to an endpoint the user supplies, not a Cove AI product.

## Social preview

Upload `assets/readme/social-preview-1280x640.png` under **Settings > General > Social preview**.

Guidance:

- 1280x640 PNG, under 1 MB if possible.
- Product name large enough to read in a timeline.
- One line of positioning, not a feature list.
- Real UI, not a fake dashboard.
- Avoid text smaller than 24px at 1280px wide.
- Keep the current version and bundle claim out of the image so it does not age badly.

Suggested overlay copy:

```text
Cove
Your calm corner of the web.
Local-first. Open source. No account.
```

## Release title and notes

Title:

```text
Cove 1.0.0 “Horizon” — 2027 Edition
```

Edition note for release copy: “2027 Edition” is the edition label for the 1.0 release and its refreshed website; the release date is **2026-12-29**.

Notes outline (released v1.0.0):

```markdown
## Highlights — Cove 1.0.0 “Horizon” (2027 Edition)
- First stable release (2026-12-29): the complete Horizon program M0–M8 plus the 2027 Edition website and cleaner side dock
- Split code budgets: 140 KB initial new-tab path, 45 KB per lazy surface, 45 KB Everywhere entry, 10 KB background, 320 KB total runtime
- Stillwater calm home stage (`5`) with reduced chrome and a Room switcher rail; Rooms (Plan / Read / Write starters, up to 12) and Layout 2.0 spans/density
- Worlds: five read-only starter scene + optics presets plus up to 12 custom Worlds, and a lazy Studio Gallery
- Workspace-aware tab triage (Updates filter, per-window colored domain grouping) and scoped, editable, restorable Tab Sessions
- Quick Capture inbox (`C`, context menu Capture to Cove, inline `todo:`/`link:` palette capture) for local tasks, notes, and links
- Sidekick (`S`): read-only local briefing of Room, focus, inbox, reading, notes, and workspace
- Focus Review: rolling seven-day summary, session notes, repeat sprint, editable/deletable completed sessions; dismissible sound suggestions; Deep Brown Noise as a sixth procedural texture
- Library: Read Later merged with cached Discover articles, full-text search, local tags, unread filter, HTML export, print; Reader serif/sans, scale, paper tones, print/export
- Optional, off-by-default Cove Mind: OpenAI-compatible endpoint you configure, key never stored in settings/backups, untrusted source wrapping, confirmed note writes
- Welcome to Cove first-run tour with per-feature network switches and replay; settings schema v11, backup schema v8, 12 Settings sections
- Cove Everywhere: separate installable offline PWA companion (`dist-everywhere/`, precaching service worker) for Read Later, Notes, Quick Capture, and JSON continuity; no extension APIs or network calls
- Single-column side dock with lazy Cove tools panel (2.6 KB), count chips, keyboard navigation, Escape close, and focus restore
- 2027 Edition website at https://appcove.vercel.app/ (separate `cove-landing` Next.js project): Horizon tour, live Discover preview, install guide, features and budgets, comparison, privacy and network ledger, changelog, JSON-LD, sitemap, robots.txt, llms.txt, llms-full.txt, humans.txt, and security.txt

## Measurements (v1.0.0 build)
- 139.4 KB initial new-tab path (140 KB limit) / 30.0 KB largest lazy surface (45 KB limit) / 41.5 KB Everywhere entry (45 KB limit) / 1.7 KB background (10 KB limit) / 289.2 KB total runtime including Everywhere (320 KB limit), gzipped JS + CSS
- 149 unit tests across 21 files + 3 integration audits + 41 Playwright E2E/axe tests (47 including 6 platform-specific visual baselines)
- Manifest V3, strict CSP, no inline script; automated axe checks only, not a formal WCAG audit

## Install
Install manually from https://appcove.vercel.app/install or GitHub Releases: download `cove-chrome-mv3-v1.0.0.zip` or `cove-firefox-mv3-v1.0.0.zip`, unzip, and load it in your browser. Cove is not on the Chrome Web Store or Firefox Add-ons yet. Everywhere is built separately with `npm run build:everywhere` and is not hosted as a service.

## Known limitations
- No sync or account
- No paywall bypass
- No formal WCAG audit (automated axe checks only)
- Some publishers block extraction
- Manual install only in 1.0.0; Firefox release requires signed add-ons for persistent installs
- Cove Mind, when enabled, requires your own endpoint/model and its output can be wrong
- Everywhere is a companion, not an extension replacement, and does not sync automatically

## Verification
See SHA256SUMS.txt, release-manifest.json, and the checksum table on https://appcove.vercel.app/install.
```

## Pinned issue

Title: **Start here: install, known limitations, and broken-feed reports**

Body:

```markdown
Welcome to Cove.

- Install: use the guide at https://appcove.vercel.app/install or download the Chrome or Firefox ZIP from Releases, unzip, and load it manually.
- Requirements: Chrome/Brave/Arc/Edge, or Firefox 140+/Zen.
- Not available on a store yet. Do not use a store listing claiming to be Cove.
- Privacy: read https://appcove.vercel.app/privacy or docs/privacy.md for the complete network ledger.
- Broken feed: include the publisher, feed URL, browser, and a screenshot.
- Security: use GitHub Security Advisories, not a public issue.

Known limits: no sync, no paywall bypass, no formal WCAG audit (automated axe checks only), and some article pages cannot be extracted. Cove Mind is optional, off by default, and needs your own endpoint/model; Cove Everywhere is a separate offline companion PWA that does not sync automatically.
```

## Discussion categories

Enable Discussions with:

- **Announcements** - releases and project news.
- **Q&A** - install and usage questions.
- **Show and tell** - setups, screenshots, forks.
- **Ideas** - roadmap proposals.
- **General** - everything else.

Pin the start-here issue in Issues and a welcome post in Discussions.

## Repository settings checklist

- [ ] Description set.
- [ ] Website set.
- [ ] Topics set.
- [ ] Social preview uploaded.
- [ ] Issues enabled.
- [ ] Discussions enabled.
- [ ] Security advisories enabled.
- [ ] Dependabot alerts enabled.
- [ ] Secret scanning enabled where available.
- [ ] Branch protection on `main`: require CI, require review, no force push.
- [ ] Actions permissions restricted to read by default.
- [ ] Release immutability enabled if available.
- [ ] Wiki disabled unless actively maintained.
- [ ] Projects disabled unless used.

## README badges

Use only badges that resolve:

- release version from GitHub,
- license from GitHub,
- CI status from the workflow,
- bundle budget static badge only if it matches the measured build,
- Manifest V3 static badge,
- "no telemetry" static badge, phrased precisely.

Do not add:

- Chrome Web Store rating,
- Firefox Add-ons users,
- Product Hunt badge,
- "GitHub trending",
- "repo of the month",
- any award not actually received.

## Profile and organization

If the project later moves to an organization:

- keep the repository name `cove`,
- preserve release asset names and checksums,
- update `homepage`, `repository`, and `bugs` in `package.json`,
- redirect the old URLs,
- update the security contact and citation file.

## Related reading

- [SEO and AEO](seo-aeo.md)
- [Launch kit](launch-kit.md)
- [Brand](brand.md)
- [Publish to GitHub](publish-to-github.md)
