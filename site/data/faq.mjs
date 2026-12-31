/**
 * Single source of truth for the website FAQ.
 * The visible FAQ page and the FAQPage JSON-LD are both generated from this list,
 * and tests compare it with assets/seo/structured-data.json so answers cannot drift.
 */
export const FAQ = [
  {
    id: 'what-is-cove',
    category: 'Basics',
    q: 'What is Cove?',
    a: 'Cove is a free, open-source browser new tab extension that combines a calm workspace, a local-first RSS newsroom, an offline article reader, and focus tools in one Manifest V3 extension. It is built with Svelte 5 and TypeScript, stores data in your browser profile, and requires no account, no analytics, and no Cove server.'
  },
  {
    id: 'free-open-source',
    category: 'Basics',
    q: 'Is Cove free and open source?',
    a: 'Yes. Cove is licensed under Apache-2.0. There is no subscription, paid tier, account, or advertising. You can inspect the source, build it yourself, and modify it under the license.'
  },
  {
    id: 'what-is-2027-edition',
    category: 'Basics',
    q: 'What is the Cove 2027 Edition?',
    a: 'The Cove 1.0 “Horizon” release is published as the Cove 2027 Edition, a product edition label covering the Horizon release and its refreshed website. The release itself is dated December 29, 2026, and the software version is 1.0.0.'
  },
  {
    id: 'new-in-1-0',
    category: 'Basics',
    q: 'What is new in Cove 1.0 “Horizon”?',
    a: 'Cove 1.0 ships the Horizon program: split code budgets, a redesigned single-column side dock with a lazy Tools panel, the Stillwater calm home stage, local Rooms, Layout 2.0 spans and density, named Worlds with a lazy Studio Gallery, workspace-aware tab triage and editable tab sessions, Quick Capture, the read-only Sidekick briefing, Focus Review with session notes and sound suggestions, Deep Brown Noise, Library search and tags, reader typography and export, optional off-by-default Cove Mind, a first-run Welcome tour, and the separate Cove Everywhere offline PWA companion. The shipped settings schema is v11, backup schema v8, and Settings Studio has 12 sections.'
  },
  {
    id: 'account-sync',
    category: 'Privacy',
    q: 'Does Cove require an account or cloud sync?',
    a: 'No. There is no Cove account and no Cove sync service. Settings, notes, sessions, Quick Capture items, feeds, Read Later tags, and the local ranking profile stay in browser storage. You move data between devices with a validated JSON export and import (backup schema v8).'
  },
  {
    id: 'telemetry',
    category: 'Privacy',
    q: 'Does Cove collect telemetry?',
    a: 'No. Cove includes no analytics, crash reporting, session replay, advertising SDK, or Cove telemetry endpoint. It does make network requests for features you enable, such as RSS feeds, weather, article extraction, favicons, and live search suggestions. Those requests go to publishers and public services, not to a Cove analytics service. The installed extension also caches a read-only GitHub latest-release check for six hours to show an update notice; that request carries no user data and does not run in the web preview or in Cove Everywhere.'
  },
  {
    id: 'data-leaves-device',
    category: 'Privacy',
    q: 'What data can leave my device?',
    a: 'Only requests for features described in the network ledger: curated RSS feeds and three keyless public APIs (Spaceflight News, DEV.to, Hacker News Algolia), the RSS widget, Open-Meteo weather and geocoding, DuckDuckGo search suggestions, favicon services, page URLs you save or open for reading, optional Unsplash wallpapers (off by default), the installed-extension GitHub release check, and the optional Cove Mind endpoint you configure. No request includes a Cove account or advertising identifier. Cove Everywhere makes no network calls.'
  },
  {
    id: 'offline',
    category: 'Offline',
    q: 'Does Cove work offline?',
    a: 'The shell, fonts, wallpapers, notes, settings, Rooms, focus timer, Focus Review, Quick Capture, Sidekick, Library, sound engine, cached Discover feed, and up to 120 cached full articles work offline. New feeds, uncached articles, weather refreshes, and optional images need a network connection. The separate Cove Everywhere PWA is fully offline after install.'
  },
  {
    id: 'setup',
    category: 'Install',
    q: 'How do I install Cove?',
    a: 'Cove 1.0.0 is installed manually from GitHub Releases or the website download links. For Chrome, Brave, Arc, or Edge, download the Chrome MV3 ZIP, unzip it into a permanent folder, open the browser extensions page, enable Developer mode, choose Load unpacked, and select the folder. For Firefox 140+ or Zen, download the Firefox MV3 ZIP and load its manifest.json from about:debugging, or use Firefox Developer Edition or Nightly for a persistent unsigned install. Cove is not on the Chrome Web Store or Firefox Add-ons yet.'
  },
  {
    id: 'store',
    category: 'Install',
    q: 'Is Cove on the Chrome Web Store or Firefox Add-ons?',
    a: 'No. Cove 1.0.0 is distributed as manual-install archives from GitHub Releases and this website. Store submission is a roadmap item. Do not trust a store listing claiming to be Cove.'
  },
  {
    id: 'ai',
    category: 'AI',
    q: 'Does Cove include AI?',
    a: 'Cove includes an optional AI bridge called Cove Mind that is off by default. No provider, model, or API key ships with Cove. If you enable it and configure an OpenAI-compatible chat-completions endpoint (HTTPS or loopback HTTP only), you can run Summarize, Action checklist, or Questions. Source text is capped at 12,000 characters and wrapped as untrusted data, notes are written only after you confirm, and the API key stays in memory and sessionStorage rather than settings or backups.'
  },
  {
    id: 'everywhere',
    category: 'Basics',
    q: 'What is Cove Everywhere?',
    a: 'Cove Everywhere is a separate installable offline PWA companion built from the same repository to dist-everywhere/, never inside the extension archive. It offers Read Later, Notes, Quick Capture, and Continuity import/export using the shared CoveFullExport JSON format. It makes no network calls, uses no extension APIs, needs no account, and is not a mobile new-tab override or a sync service.'
  },
  {
    id: 'rooms-worlds',
    category: 'Features',
    q: 'What are Rooms and Worlds?',
    a: 'Rooms are named local workspace contexts that remember visible Bento cards, Quick Access groups, atmosphere, and Focus Sound mix; starter Rooms are Plan, Read, and Write, with up to 12 local Rooms. Worlds are named local scene and optics presets with five read-only starters and up to 12 custom Worlds. Both are stored locally and travel in JSON backups. They are not cloud profiles.'
  },
  {
    id: 'news-sources',
    category: 'Features',
    q: 'How many news sources does Cove Discover include?',
    a: 'Cove Discover includes 11 curated RSS/Atom sources plus 3 keyless public APIs (Spaceflight News, DEV.to, and Hacker News Algolia), and you can add custom RSS/Atom feeds. Ranking runs on-device with an 18-hour freshness half-life and local feedback.'
  },
  {
    id: 'size',
    category: 'Features',
    q: 'How large is Cove?',
    a: 'On the 1.0.0 release build, the gzipped initial new-tab path is 139.3 KB (limit 140 KB), the largest lazy surface is Settings Studio at 30.0 KB (limit 45 KB), the Everywhere entry is 41.6 KB (limit 45 KB, plus a 0.7 KB service worker), the background worker is 1.7 KB (limit 10 KB), and total runtime is 289.2 KB including Everywhere (limit 320 KB). These are runtime code weights, not download sizes: the full archive also includes local wallpapers and fonts.'
  },
  {
    id: 'paywalls',
    category: 'Privacy',
    q: 'Does Cove bypass paywalls?',
    a: 'No. Cove extracts only the article content a publisher serves to the browser. If extraction is blocked or a login is required, Cove links to the original page instead of bypassing it.'
  },
  {
    id: 'audio',
    category: 'Features',
    q: 'Is Cove’s Focus Sound medically proven?',
    a: 'No. Focus Sound is a procedural ambient synthesizer with four modes and six textures, including Deep Brown Noise. It is not a medical device and does not claim to treat ADHD, anxiety, sleep disorders, tinnitus, or any other condition. Sound suggestions are dismissible local heuristics, not clinical advice.'
  },
  {
    id: 'browsers',
    category: 'Install',
    q: 'Which browsers does Cove support?',
    a: 'Cove ships Manifest V3 packages for Chrome, Brave, Arc, Edge, Firefox 140+, and Zen Browser. Chromium browsers use the Chrome MV3 package; Firefox and Zen use the Firefox MV3 package. Safari is not packaged in 1.0.0.'
  },
  {
    id: 'uninstall-update',
    category: 'Install',
    q: 'How do I update, back up, or uninstall Cove?',
    a: 'To update, download the newer archive, unzip it over your Cove folder, and reload the extension in your browser extensions page. To back up or move data, use Settings > Backup & Updates to export a JSON backup (schema v8); the Cove Mind API key is never included. To remove local data, use the factory reset in Backup & Updates or uninstall the extension. There is no auto-update channel for manual installs.'
  }
];

export default FAQ;
