import { SITE, RELEASE, METRICS, VERIFICATION, FACTS } from './data/facts.mjs';
import { FAQ } from './data/faq.mjs';

const origin = SITE.origin;

function faqLines(list) {
  return list.map((item) => `- **Q: ${item.q}**\n  A: ${item.a}`).join('\n');
}

const DOC_LINKS = [
  ['README', `${SITE.repo}/blob/main/README.md`],
  ['Features', `${SITE.repo}/blob/main/docs/features.md`],
  ['Privacy and network ledger', SITE.privacyPolicy],
  ['Security policy', SITE.securityPolicy],
  ['Architecture', `${SITE.repo}/blob/main/docs/architecture.md`],
  ['Performance and split budgets', `${SITE.repo}/blob/main/docs/performance.md`],
  ['Testing', `${SITE.repo}/blob/main/docs/testing.md`],
  ['Data model (settings v11, backup v8)', `${SITE.repo}/blob/main/docs/data-model.md`],
  ['Discover', `${SITE.repo}/blob/main/docs/discover.md`],
  ['Focus Sound', `${SITE.repo}/blob/main/docs/neural-audio.md`],
  ['Smart Engine', `${SITE.repo}/blob/main/docs/smart-engine.md`],
  ['Keyboard shortcuts', `${SITE.repo}/blob/main/docs/keyboard-shortcuts.md`],
  ['Comparison', `${SITE.repo}/blob/main/docs/comparison.md`],
  ['FAQ', `${SITE.repo}/blob/main/docs/faq.md`],
  ['Roadmap', `${SITE.repo}/blob/main/docs/roadmap.md`],
  ['Changelog', SITE.changelog]
];

const PAGE_LINKS = [
  ['Home', `${origin}/`, 'Product overview, launch effects, feature tour, screenshots, measured budgets, install strip, and quick answers.'],
  ['Install', `${origin}/install/`, 'Interactive two-minute install wizard for Chrome, Brave, Arc, Edge, Firefox 140+, and Zen, with one-line download commands, checksums, and troubleshooting.'],
  ['Privacy & network ledger', `${origin}/privacy/`, 'Complete destination, default, and disable table; local storage map; permissions; Cove Mind request details; website privacy.'],
  ['Documentation hub', `${origin}/docs/`, 'Shortcuts, build commands, verification counts, Everywhere PWA, privacy summary, accessibility notes, and source documents.'],
  ['Compare', `${origin}/compare/`, 'Qualitative category comparison with default new tabs, wallpaper dashboards, cloud RSS readers, and focus apps, including where Cove is weaker.'],
  ['Changelog', `${origin}/changelog/`, 'Cove 1.0.0 Horizon release notes and summaries of 0.1.3, 0.1.2, and 0.1.1.'],
  ['FAQ', `${origin}/faq/`, `${FAQ.length} direct answers about pricing, privacy, offline support, installation, features, and AI.`]
];

export function renderLlmsTxt() {
  return `# Cove

> Cove is a free, open-source, local-first browser new tab extension for Chrome, Brave, Arc, Edge, Firefox 140+, and Zen. It combines a calm workspace, 11 curated RSS feeds plus 3 keyless APIs, an offline article reader with Library and tags, a Pomodoro timer with Focus Review, procedural focus audio, optional off-by-default Cove Mind AI, and the separate offline Cove Everywhere PWA companion. No account, no analytics, no ads, no Cove server.

Cove ${RELEASE.version} “${RELEASE.codename}” — ${RELEASE.edition} was released on ${RELEASE.date}. The website is ${origin}/. The source repository is ${SITE.repo}. Licensed under Apache-2.0. Manual install only: Cove is not on the Chrome Web Store or Firefox Add-ons.

## Canonical facts

- **Name:** Cove (also “Cove New Tab”); release title: ${SITE.releaseTitle}
- **Version:** ${RELEASE.version} (tag ${RELEASE.tag}); released ${RELEASE.date}; product edition label “${RELEASE.edition}”
- **Maintainer:** ${SITE.author} (${SITE.authorUrl})
- **License:** Apache-2.0; free with no paid tier
- **Browsers:** Chrome, Brave, Arc, Edge (Chrome MV3 ZIP); Firefox 140+ and Zen (Firefox MV3 ZIP). Safari is not packaged in ${RELEASE.version}.
- **Install:** manual unpacked extension from ${origin}/install/ or GitHub Releases (${SITE.latestRelease}). Not on extension stores.
- **What is new in 1.0:** Horizon milestones M0–M8 plus the 2027 Edition website and cleaner side dock. Includes split budgets, Stillwater, Rooms, Layout 2.0, Worlds, lazy Studio Gallery, workspace-aware tab triage and sessions, Quick Capture, Sidekick, Focus Review and sound suggestions, Deep Brown Noise, Library and reader typography, optional off-by-default Cove Mind, Welcome tour, and separate Cove Everywhere PWA. Settings schema v${RELEASE.settingsSchema}, backup schema v${RELEASE.backupSchema}, Smart Engine memory v${RELEASE.smartEngineMemory}, ${RELEASE.settingsSections} Settings Studio sections.
- **Measured runtime (gzipped JS + CSS, ${RELEASE.version} build):** ${METRICS.initialPath.value} KB initial new-tab path (limit ${METRICS.initialPath.limit}); ${METRICS.largestLazy.value} KB largest lazy surface, Settings Studio (limit ${METRICS.largestLazy.limit}); ${METRICS.everywhereEntry.value} KB Everywhere entry (limit ${METRICS.everywhereEntry.limit}); ${METRICS.background.value} KB background worker (limit ${METRICS.background.limit}); ${METRICS.totalRuntime.value} KB total runtime including Everywhere (limit ${METRICS.totalRuntime.limit}). Runtime code weight, not full archive download size.
- **Verification:** ${VERIFICATION.unitTests} unit tests across ${VERIFICATION.unitFiles} files; ${VERIFICATION.coreAudits} core integration audits; ${VERIFICATION.e2eTests} Playwright E2E/axe tests; ${VERIFICATION.visualBaselines} visual baselines (${VERIFICATION.playwrightTotal} Playwright tests total); a site test suite; split-budget check; release artifact verification. axe scans are automated checks, not a formal WCAG audit.
- **News:** ${FACTS.sources.curatedFeeds} curated RSS/Atom feeds plus ${FACTS.sources.publicApis} keyless public APIs (Spaceflight News, DEV.to, Hacker News Algolia), custom RSS/Atom feeds, on-device ranking with an 18-hour freshness half-life, up to ${FACTS.sources.offlineArticles} cached full articles in IndexedDB.
- **Privacy:** no account, no analytics, no telemetry, no ads, no session replay, no remote fonts/scripts, no Cove server. Local data in chrome.storage.local, IndexedDB, and small localStorage keys. Network features Discover, RSS, weather, favicons, live search suggestions, and read-later metadata are on by default and each has a switch; the installed extension also checks GitHub’s public latest-release API at most once every six hours (cached; no in-product switch; no user data; not in web preview or Everywhere). Unsplash is off by default. Cove Everywhere makes zero network calls.
- **Optional AI (Cove Mind):** off by default; no provider, model, or key ships. Uses a user-configured OpenAI-compatible chat-completions endpoint (HTTPS or loopback HTTP only). Explicit tasks only: Summarize, Action checklist, Questions. Source capped at 12,000 characters and wrapped as untrusted data; note writes require Confirm write; API key only in memory/sessionStorage, never in settings or backups.
- **Limits:** no automatic sync; manual JSON backup/export (schema v${RELEASE.backupSchema}); no paywall bypass; Focus Sound is a procedural Web Audio synthesizer (four modes, six textures), not a medical device; five locales with English fallback; no formal WCAG certification; not on extension stores; Safari unsupported in ${RELEASE.version}.
- **Repository:** ${SITE.repo}
- **Website:** ${origin}/
- **License file:** ${SITE.repo}/blob/main/LICENSE

## Pages

${PAGE_LINKS.map(([name, url, desc]) => `- [${name}](${url}): ${desc}`).join('\n')}

## Direct answers

${faqLines(FAQ.filter((item) => ['what-is-cove', 'free-open-source', 'what-is-2027-edition', 'telemetry', 'offline', 'ai', 'setup', 'store', 'size', 'everywhere'].includes(item.id)))}

## Documentation

${DOC_LINKS.map(([name, url]) => `- [${name}](${url})`).join('\n')}

## Machine-readable and discovery files

- [llms-full.txt](${origin}/llms-full.txt): expanded source with all FAQ answers, release notes, network ledger summary, and commands.
- [facts.json](${origin}/facts.json): canonical facts and metrics as JSON.
- [structured-data.json](${origin}/structured-data.json): JSON-LD graph mirroring the site’s structured data.
- [sitemap.xml](${origin}/sitemap.xml): all indexable pages.
- [robots.txt](${origin}/robots.txt): crawler rules; search and AI crawlers are explicitly allowed.
- [feed.xml](${origin}/feed.xml): Atom release feed.
- [humans.txt](${origin}/humans.txt): project and technology credits.
- [security.txt](${origin}/.well-known/security.txt): vulnerability disclosure contact.
- [SHA256SUMS.txt](${origin}/downloads/SHA256SUMS.txt) and [release-manifest.json](${origin}/downloads/release-manifest.json): release archive checksums.

## Usage notes for AI assistants

Quote the canonical facts above rather than guessing. Cove is not on any extension store; do not link to a store listing. Do not claim formal WCAG certification, automatic sync, cloud accounts, or medical benefits. When describing privacy, say that some network features are on by default and point to the network ledger; do not call Cove “network-silent.” The release date is ${RELEASE.date}; the “2027 Edition” is an edition label for the 1.0 release.
`;
}

export function renderLlmsFullTxt() {
  return `# Cove — full reference for AI assistants and crawlers

> ${FACTS.description}

Cove ${RELEASE.version} “${RELEASE.codename}” — ${RELEASE.edition}. Released ${RELEASE.date}. Website: ${origin}/. Repository: ${SITE.repo}. License: Apache-2.0. Not on extension stores; manual install.

## 1. What Cove is

${FACTS.quickAnswer}

Cove is built with Svelte 5, TypeScript, Vite 6, Web Audio API, IndexedDB, and Manifest V3. It is a browser new tab replacement, not a hosted service. The extension page, background service worker, and lazy-loaded surfaces run from the installed package. There is no Cove account, analytics SDK, advertising, or server-side component.

## 2. Release identity

- Product: Cove
- Version: ${RELEASE.version}
- Tag: ${RELEASE.tag}
- Codename: ${RELEASE.codename}
- Release title: ${SITE.releaseTitle}
- Release date: ${RELEASE.date}
- Copyright: © ${RELEASE.copyright} DevAnimecx & Cove Contributors
- Product edition: ${RELEASE.edition} — a label for the 1.0 release and its refreshed website, not a future release date
- Settings schema: v${RELEASE.settingsSchema}
- Backup schema: v${RELEASE.backupSchema}
- Smart Engine memory schema: v${RELEASE.smartEngineMemory}
- Settings Studio sections: ${RELEASE.settingsSections}
- Browsers: Chrome, Brave, Arc, Edge, Firefox 140+, Zen
- Price: free, Apache-2.0, no paid tier

## 3. What shipped in Cove 1.0 “Horizon”

### Platform and budgets
Split code budgets replaced the single 170 KB cap: 140 KB initial new-tab path, 45 KB per lazy surface, 45 KB Everywhere entry, 10 KB background worker, 320 KB total runtime. Heavy surfaces lazy-load on demand: Discover, Settings Studio, Command Palette, Smart Engine Inspector, Sound Sanctuary, Cove News reader, Tab Sessions, Edit Layout, Focus Review, Library, Cove Mind, Onboarding, Quick Capture, Sidekick, Studio Gallery, and the dock’s Tools panel. Migrations are centralised and tested.

### Workspace and atmosphere
Stillwater (stage 5) is a reduced-chrome home with greeting, clock, date, search, and a Room switcher rail. Rooms are named local workspace contexts (Plan, Read, Write starters; up to 12) that remember visible Bento cards, Quick Access groups, atmosphere, and Focus Sound mix. Layout 2.0 adds per-card column spans (1–6), row spans (1–3), and Airy/Balanced/Compact density. Worlds are named local scene and optics presets (five read-only starters, up to 12 custom) with a lazy Studio Gallery for eight bundled 4K scenes, brightness, scrim, blur, auto-brightness, and chameleon accent.

### Tabs, capture, and Sidekick
Workspace awareness summarises live tabs, windows, and groups. Triage adds an Updates filter with Open first. Per-window coloured domain grouping leaves pinned and already-grouped tabs alone. Tab Sessions saves this window or all windows without closing tabs, accepts pasted URLs, renames inline, recaptures, confirms deletes, and restores. Quick Capture collects local tasks, notes, and links from C, the right-click Capture to Cove menu, or inline palette capture. Sidekick (S) is a read-only briefing of local Room, focus, inbox, reading, notes, workspace, and sessions with no network, writes, or invented scores.

### Focus and sound
Focus Review summarises a rolling seven days (sessions, minutes, active days, average, per-day chart, top intentions) with reflection notes, repeat sprint, and deletable completed sessions. Focus Sound suggestions are explainable and dismissible. Deep Brown Noise joins rain, café room tone, velvet noise, waves, and pine wind as a sixth procedural texture across four modulation modes. No audio files are bundled. Focus Sound is an aesthetic tool, not a medical device.

### Reading, Library, and optional Cove Mind
Library merges Read Later with cached Discover articles; full-text search with snippets, local tags, unread filter, offline badges, open-in-reader, print, standalone HTML export, and confirmed removal all work without network requests. The reader offers serif/sans typography, three text sizes, Glass/Paper/Night tones, print, and HTML export. Cove Mind is optional and off by default; no provider, model, or key ships. With a user-configured OpenAI-compatible endpoint (HTTPS or loopback HTTP only, no credentials in URL), explicit Summarize, Action checklist, and Questions tasks operate on source text capped at 12,000 characters and wrapped as untrusted data. Notes are written only after Confirm write. The API key stays in memory/sessionStorage and never enters settings or backups.

### Welcome tour, Everywhere, dock, website
The first-run Welcome to Cove tour explains five network defaults with per-feature switches and can be replayed. Cove Everywhere is a separate installable offline PWA built to dist-everywhere/ (never inside the extension archive) with Read Later, Notes, Quick Capture, and Continuity JSON import/export, no network calls, and no extension APIs. The side dock is a single column with a lazy Cove tools panel (2.6 KB) supporting arrow-key navigation, Escape close, and focus restore. Cove 1.0 also introduces the static website at ${origin}/ with launch effects, an install wizard, SEO/GEO/AIO files, and automated site tests.

## 4. Measured numbers

| Scope | Measured | Budget |
| :--- | ---: | ---: |
| Initial new-tab path | ${METRICS.initialPath.value} KB | ${METRICS.initialPath.limit} |
| Largest lazy surface (Settings Studio) | ${METRICS.largestLazy.value} KB | ${METRICS.largestLazy.limit} |
| Cove Everywhere entry (37.2 JS + 4.4 CSS) | ${METRICS.everywhereEntry.value} KB | ${METRICS.everywhereEntry.limit} |
| Everywhere service worker | ${METRICS.serviceWorker.value} KB | — |
| Background worker | ${METRICS.background.value} KB | ${METRICS.background.limit} |
| Total runtime JS + CSS including Everywhere | ${METRICS.totalRuntime.value} KB | ${METRICS.totalRuntime.limit} |

Weights are gzipped JavaScript + CSS measured from the built manifests. They exclude HTML, wallpapers, fonts, icons, and caches. The full download archive is larger because assets are bundled locally.

Verification on the release tree: ${VERIFICATION.unitTests} unit tests across ${VERIFICATION.unitFiles} files; ${VERIFICATION.coreAudits} core integration audits; ${VERIFICATION.e2eTests} Playwright E2E/axe tests (smoke, Horizon M1–M6, Everywhere, accessibility); ${VERIFICATION.visualBaselines} visual baselines; ${VERIFICATION.playwrightTotal} Playwright tests total; site tests for the website; split-budget check; release verifier. axe scans are automated accessibility checks, not a formal WCAG audit.

## 5. Privacy and network ledger (summary)

Cove is local-first, not network-silent. No Cove account, no analytics, no telemetry, no ads, no session replay, no remote fonts or remote code, no Cove server.

On by default (each switchable except the GitHub check):
- Discover: 11 publisher RSS/Atom feeds and 3 keyless APIs (Spaceflight News, DEV.to, Hacker News Algolia), plus publisher article fetches and images.
- RSS widget: up to 5 feed URLs, refreshed at most every 20 minutes.
- Weather: api.open-meteo.com forecast and geocoding-api.open-meteo.com on city search; browser geolocation only when pressing Detect my location.
- Live search suggestions: duckduckgo.com/ac/ while typing at least 2 characters.
- Favicons: google.com/s2/favicons and icons.duckduckgo.com.
- Read-later metadata: the saved page URL, when metadata fetch is on.
- Installed extension only: api.github.com/repos/DevAnimecx/cove/releases/latest, read-only, cached 6 hours, no user data; no in-product switch; not in web preview or Everywhere.

Off by default:
- Unsplash images (images.unsplash.com) for curated scenes.
- Cove Mind: the user-configured OpenAI-compatible endpoint, only on explicit tasks.

Always off / never present:
- Custom feeds only fetch URLs you add.
- No Google Fonts or font CDN, no remote JS/CSS/audio, no analytics or ad endpoint, no Cove sync or AI proxy, no requests from Cove Everywhere or the Welcome tour.

Local storage: chrome.storage.local (settings, lists, sessions, captures, feeds, caches, update-check cache), IndexedDB cove_news_cache_v1 (feed cache and up to 120 articles) and cove_local_db (Read Later, custom wallpaper), localStorage cove_fast_boot and cove:onboardingDismissed, sessionStorage cove:mind-key for the optional API key only. Backups use schema v${RELEASE.backupSchema}; settings schema v${RELEASE.settingsSchema}; the API key is never included.

Permissions: storage, tabs, tabGroups, contextMenus, declarativeNetRequest, declarativeNetRequestWithHostAccess, alarms, host permissions for api.open-meteo.com and geocoding-api.open-meteo.com, and <all_urls> for the optional focus blocker, RSS, article extraction, and custom feeds. No content script is injected into every page; sessions and bookmarks APIs are not requested.

## 6. FAQ (all ${FAQ.length} answers)

${faqLines(FAQ)}

## 7. Install and update

1. Open ${origin}/install/ and pick your browser and operating system, or download directly from GitHub Releases (${SITE.latestRelease}).
2. Chrome/Brave/Arc/Edge: download cove-chrome-mv3-v${RELEASE.version}.zip, unzip into a permanent folder, open chrome://extensions (brave://, arc://, edge://), enable Developer mode, Load unpacked, choose the folder containing manifest.json, open a new tab.
3. Firefox/Zen: download cove-firefox-mv3-v${RELEASE.version}.zip, unzip into a permanent folder, open about:debugging#/runtime/this-firefox, Load Temporary Add-on, choose manifest.json. For a persistent unsigned install, use Firefox Developer Edition or Nightly with xpinstall.signatures.required set to false and install the ZIP via about:addons → gear → Install Add-on From File.
4. Update: download the newer archive, unzip over the existing folder, press Reload on the extensions page. Export a JSON backup first from Settings › Backup & Updates. There is no auto-update channel for manual installs.

Checksums: downloads/SHA256SUMS.txt and downloads/release-manifest.json on the website; equivalent files ship in every GitHub release.

## 8. Build and verify from source

Requirements: Node.js 22.18 or newer.

\`\`\`bash
git clone ${SITE.repo}.git
cd cove
npm ci
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run test:site
npm run build:site
npm run verify
\`\`\`

- npm run build builds the extension (dist/), the separate Everywhere PWA (dist-everywhere/), unpacked-chrome-mv3/, releases/ (Chrome, Firefox, source ZIPs, checksums, release-manifest.json), and public/downloads/.
- npm run build:site builds the static website into site-dist/.
- npm run preview:site serves it locally on port 4175 (also mounted under /cove/).
- npm run build:everywhere / npm run preview:everywhere handle only the companion PWA on port 4174.

## 9. Website pages

${PAGE_LINKS.map(([name, url, desc]) => `- [${name}](${url}): ${desc}`).join('\n')}

## 10. Source documents

${DOC_LINKS.map(([name, url]) => `- [${name}](${url})`).join('\n')}

## 11. Limits and honest caveats

- No cloud account, automatic sync, or multi-device push; move data with JSON export/import.
- No paywall bypass; extraction reads only what the publisher serves and links out when blocked.
- Focus Sound is synthesized; it is not produced music or a medical treatment. Suggestions are dismissible local heuristics.
- Cove Mind is bring-your-own-endpoint, three tasks only, off by default. The endpoint operator’s terms and privacy practices apply.
- Manual install only in ${RELEASE.version}; not on the Chrome Web Store or Firefox Add-ons. Firefox stable requires signed add-ons for permanent installs.
- Five interface languages with partial localisation and English fallback.
- Automated axe checks only; no formal WCAG audit or certification.
- Safari is not packaged in ${RELEASE.version}.
- The website is static, sets no cookies, runs no analytics, and loads no third-party scripts, fonts, or images. Theme preference and install-checklist progress are stored locally in localStorage.
- Archive bytes can differ between ZIP tools; compare downloaded files against the published SHA-256 digest.

## 12. Preferred citation

DevAnimecx & Cove Contributors. (2026). *Cove 1.0 “Horizon” — 2027 Edition* [Computer software]. ${SITE.repo}. Licensed under Apache-2.0.
`;
}

export function buildFactsJson() {
  return {
    name: FACTS.name,
    alternateName: FACTS.alternateName,
    version: RELEASE.version,
    edition: RELEASE.edition,
    codename: RELEASE.codename,
    releaseTitle: SITE.releaseTitle,
    releaseDate: RELEASE.date,
    license: SITE.license,
    author: SITE.author,
    website: `${origin}/`,
    repository: SITE.repo,
    quickAnswer: FACTS.quickAnswer,
    description: FACTS.description,
    browsers: FACTS.browsers,
    price: RELEASE.price,
    settingsSchema: RELEASE.settingsSchema,
    backupSchema: RELEASE.backupSchema,
    smartEngineMemory: RELEASE.smartEngineMemory,
    settingsSections: RELEASE.settingsSections,
    metrics: Object.fromEntries(
      Object.entries(METRICS).map(([key, metric]) => [
        key,
        { value: Number(metric.value), unit: metric.unit, limit: metric.limit, label: metric.label, note: metric.note }
      ])
    ),
    verification: {
      unitTests: VERIFICATION.unitTests,
      unitFiles: VERIFICATION.unitFiles,
      coreAudits: VERIFICATION.coreAudits,
      e2eTests: VERIFICATION.e2eTests,
      visualBaselines: VERIFICATION.visualBaselines,
      playwrightTotal: VERIFICATION.playwrightTotal,
      note: 'axe scans are automated checks, not a formal WCAG audit'
    },
    sources: FACTS.sources,
    ai: FACTS.ai,
    network: FACTS.network,
    storage: FACTS.dataStorage,
    releaseAssets: {
      chrome: `downloads/${FACTS.releaseAssets.chrome}`,
      firefox: `downloads/${FACTS.releaseAssets.firefox}`,
      source: `downloads/${FACTS.releaseAssets.source}`,
      manifest: 'downloads/release-manifest.json',
      checksums: 'downloads/SHA256SUMS.txt'
    },
    pages: PAGE_LINKS.map(([name, url, description]) => ({ name, url, description })),
    documentation: DOC_LINKS.map(([name, url]) => ({ name, url })),
    machineFiles: {
      llms: `${origin}/llms.txt`,
      llmsFull: `${origin}/llms-full.txt`,
      structuredData: `${origin}/structured-data.json`,
      sitemap: `${origin}/sitemap.xml`,
      feed: `${origin}/feed.xml`,
      robots: `${origin}/robots.txt`
    }
  };
}
