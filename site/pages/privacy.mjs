import { SITE, RELEASE } from '../data/facts.mjs';
import { esc, icon } from '../layout.mjs';
import { breadcrumbLd, webPageLd } from '../seo.mjs';

const LEDGER = [
  ['Discover curated feeds', '11 publisher RSS/Atom URLs', 'On new tab when Discover is on and cache is older than 3 minutes', 'On', 'Settings › Privacy &amp; Feeds'],
  ['Discover public APIs', '<code>api.spaceflightnewsapi.net</code>, <code>dev.to</code>, <code>hn.algolia.com</code>', 'With Discover refresh', 'On', 'Settings › Privacy &amp; Feeds'],
  ['Discover custom feeds', 'URLs you add', 'When Discover refreshes', 'Off until you add one', 'Remove the feed'],
  ['Article prefetch', 'Publisher article URL', 'Lead story prewarm, hover, or reader open', 'On with Discover', 'Disable Discover'],
  ['Article images', 'Publisher / CDN image URLs', 'When a story or article renders', 'On with Discover', 'Disable Discover or block images'],
  ['Open Graph enrichment', 'Publisher article URL', 'When a feed item has no banner or description', 'On with Discover', 'Disable Discover'],
  ['RSS widget', 'Up to 5 feed URLs', 'On new tab, at most every 20 minutes', 'On', 'Settings › Privacy &amp; Feeds'],
  ['Weather forecast', '<code>api.open-meteo.com</code>', 'On new tab when weather is on; 30-minute cache', 'On', 'Settings › General'],
  ['Weather geocoding', '<code>geocoding-api.open-meteo.com</code>', 'When you search for a city', 'On demand', 'Use a fixed location'],
  ['Browser geolocation', 'Browser / OS location service', 'Only when you press <strong>Detect my location</strong>', 'Off', 'Do not press it'],
  ['Search autocomplete', '<code>duckduckgo.com/ac/</code>', 'While typing at least 2 characters, if live suggestions are on', 'On', 'Settings › Search'],
  ['Favicons', '<code>google.com/s2/favicons</code>, <code>icons.duckduckgo.com</code>', 'When a quick link or tab needs an icon', 'On', 'Settings › Appearance / Search'],
  ['Read-later metadata', 'The saved page URL', 'When you save an article, if metadata fetch is on', 'On', 'Settings › Privacy &amp; Feeds'],
  ['Unsplash scene image', '<code>images.unsplash.com</code>', 'Only when you enable Unsplash for a curated scene', 'Off', 'Keep local wallpapers'],
  ['GitHub update check', '<code>api.github.com/repos/DevAnimecx/cove/releases/latest</code> (read-only release metadata)', 'Installed extension only: on new-tab load when the 6-hour local cache is stale, and when you press <strong>Check</strong> in Settings › Backup &amp; Updates', 'On in installed extension', 'No in-product switch; answer cached 6 hours; blocking <code>api.github.com</code> stops it'],
  ['GitHub update download', '<code>github.com/DevAnimecx/cove/releases/latest/download/cove-&lt;browser&gt;-mv3.zip</code>', 'Only when you press <strong>Download</strong> for a newer release', 'Off until pressed', 'Do not press Download'],
  ['Cove Mind (optional AI)', 'The OpenAI-compatible chat-completions endpoint you configure (HTTPS or loopback HTTP only, no credentials in the URL)', 'Only when Cove Mind is enabled, an endpoint is configured, and you explicitly run Summarize, Action checklist, or Questions', 'Off', 'Keep Cove Mind disabled, clear the endpoint, or close the dialog']
];

const STORED = [
  ['Settings, layout, Rooms, Worlds, reader preferences, Cove Mind endpoint/model, onboarding flag, focus preferences', '<code>chrome.storage.local</code> key <code>settings</code>', 'Restore the workspace'],
  ['Quick links and groups, notes', '<code>chrome.storage.local</code>', 'Local shortcuts and scratchpad'],
  ['Quick Capture inbox', '<code>chrome.storage.local</code> keys <code>captures</code>, <code>pending_captures</code>', 'Local tasks, notes, and links'],
  ['Saved tab sessions', '<code>chrome.storage.local</code> key <code>sessions</code>', 'Restore saved tab sets'],
  ['RSS feeds and headlines, weather cache, smart-engine memory, Discover profile', '<code>chrome.storage.local</code>', 'Offline-friendly widgets and on-device ranking'],
  ['Discover feed cache and full articles (up to 120)', 'IndexedDB <code>cove_news_cache_v1</code>', 'Cached newsroom and offline reader'],
  ['Read-later queue with optional local tags, custom wallpaper', 'IndexedDB <code>cove_local_db</code>', 'Offline Library and background'],
  ['Pre-paint theme cache, onboarding dismissal flag', '<code>localStorage</code> keys <code>cove_fast_boot</code>, <code>cove:onboardingDismissed</code>', 'Avoid theme flash; avoid repeating the welcome tour'],
  ['GitHub update check cache', '<code>chrome.storage.local</code> key <code>cove_github_update_cache_v1</code> (extension only)', 'Version tags, timestamp, and download URL — never user data; avoids checking more than once every 6 hours'],
  ['Optional Cove Mind API key', '<code>sessionStorage</code> key <code>cove:mind-key</code> (memory mirror)', 'Authorizes explicit requests; cleared when the browser session ends; never in settings or backups']
];

const PERMISSIONS = [
  ['<code>storage</code>', 'Persist the workspace', 'Settings, notes, sessions, caches'],
  ['<code>tabs</code>', 'Tab triage and sessions', 'Read tab titles/URLs and window membership; close, mute, group, suspend, focus'],
  ['<code>tabGroups</code>', 'Group tabs by domain and show workspace groups', 'Read group titles/colors; apply colors when grouping'],
  ['<code>contextMenus</code>', 'Capture from the right-click menu', 'Save to Read Later, Capture to Cove'],
  ['<code>declarativeNetRequest</code> + <code>declarativeNetRequestWithHostAccess</code>', 'Focus blocker', 'Redirect blocked main-frame requests'],
  ['<code>alarms</code>', 'Auto-snapshot and blocker resume', 'Scheduled local jobs'],
  ['<code>https://api.open-meteo.com/*</code>', 'Weather', 'Forecast requests'],
  ['<code>https://geocoding-api.open-meteo.com/*</code>', 'City search', 'Geocoding requests'],
  ['<code>&lt;all_urls&gt;</code>', 'Focus blocker redirects, RSS, article extraction, custom feeds', 'Redirect blocked main-frame sites and fetch the sources you choose']
];

export function renderPrivacy(ctx) {
  const rel = '../';
  const ledgerRows = LEDGER.map(
    ([feature, destination, when, def, control]) => `<tr>
                <th scope="row">${feature}</th>
                <td>${destination}</td>
                <td>${when}</td>
                <td><span class="${def.startsWith('Off') ? 'no' : 'yes'}">${def}</span></td>
                <td>${control}</td>
              </tr>`
  ).join('\n              ');

  const storedRows = STORED.map(
    ([what, where, why]) => `<tr><td>${what}</td><td>${where}</td><td>${why}</td></tr>`
  ).join('\n              ');

  const permissionRows = PERMISSIONS.map(
    ([permission, why, enables]) => `<tr><th scope="row">${permission}</th><td>${why}</td><td>${enables}</td></tr>`
  ).join('\n              ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb">
          <ol class="breadcrumbs">
            <li><a href="${rel}">Home</a></li>
            <li aria-current="page">Privacy</li>
          </ol>
        </nav>
        <div class="page-hero__inner">
          <div>
            <p class="eyebrow">Privacy &amp; network ledger · Cove ${esc(RELEASE.version)}</p>
            <h1>Privacy is a <em>ledger</em>, not a slogan.</h1>
            <p class="lede">Cove has no account, no analytics, no ads, and no Cove server. Local-first does not mean network-silent: here is every destination, every default, every permission, and every control.</p>
          </div>
          <div class="page-hero__aside">
            <div class="callout">
              ${icon('shield', 'icon', 19)}
              <p><strong>Source of truth:</strong> this page summarises the complete <a href="${SITE.privacyPolicy}" rel="noopener">privacy policy and network ledger</a> in the repository. When a network surface changes, both are updated in the same release.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="short-version">
      <div class="container">
        <div class="answer-box" data-reveal>
          <span class="answer-box__label">The short version</span>
          <p><strong>No Cove account, no Cove analytics, no telemetry, no crash reporting, no session replay, no advertising SDK, and no Cove server.</strong> Settings, notes, sessions, Rooms, Worlds, captures, and reading data live in your browser profile. Several network features are on by default because Cove is a working newsroom and weather surface: Discover feeds and APIs, the RSS widget, weather, live search suggestions, favicons, and read-later metadata. Each of those has a switch, and the first-run Welcome tour explains them. The installed extension also checks GitHub's public latest-release API at most once every six hours so Settings can show an update notice; there is no in-product switch for that check. Cove Mind is off by default. Cove Everywhere makes zero network requests.</p>
        </div>

        <div class="three-col mt-3">
          <article class="card" data-reveal>
            <div class="card__icon">${icon('lock', 'icon icon--lg', 24)}</div>
            <h2 class="h4">Everything stays local by default</h2>
            <p>Data is stored in <code>chrome.storage.local</code>, IndexedDB, and small <code>localStorage</code> keys in your browser profile. There is no server-side copy and no sync service. Uninstalling or clearing extension data removes it.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="70">
            <div class="card__icon">${icon('globe', 'icon icon--lg', 24)}</div>
            <h2 class="h4">Requests go where the feature says</h2>
            <p>Discover, RSS, weather, suggestions, and favicons talk directly to publishers and public services. They can see your IP address and timing like any web request. Cove does not proxy, log, or resell them.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="140">
            <div class="card__icon">${icon('sparkles', 'icon icon--lg', 24)}</div>
            <h2 class="h4">No hidden AI, no hidden fonts</h2>
            <p>No AI provider, model, or key ships with Cove. No remote fonts, remote JavaScript, remote CSS, remote audio, analytics pixels, or ad feeds are loaded by the extension or by this website.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section section--alt" id="network-ledger" aria-labelledby="ledger-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Complete production network surface</p>
            <h2 class="section-title" id="ledger-title">The network <em>ledger.</em></h2>
            <p>Every destination the extension can contact on Cove ${esc(RELEASE.version)}, when it is contacted, its default, and how to turn it off. The Horizon release adds only the optional, user-configured Cove Mind endpoint — no other network destination.</p>
          </div>
        </div>
        <div class="table-wrap" data-reveal>
          <table>
            <caption>Production network ledger for Cove ${esc(RELEASE.version)}. Exact source URLs are visible in the repository.</caption>
            <thead>
              <tr><th scope="col">Feature</th><th scope="col">Destination</th><th scope="col">When</th><th scope="col">Default</th><th scope="col">How to disable</th></tr>
            </thead>
            <tbody>
              ${ledgerRows}
            </tbody>
          </table>
        </div>

        <div class="callout mt-3">
          ${icon('external', 'icon', 19)}
          <p><strong>About the GitHub update check:</strong> it fetches only the public latest-release tag so Settings can tell you whether a newer release exists. It sends no Cove identifier, settings, history, or reading data. Its cache stores version tags, the check time, and the download URL for six hours. It does not run in the web preview or in Cove Everywhere and is not one of the five switches in the Welcome tour. Blocking <code>api.github.com</code> stops it; manual updates still work.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="never-title">
      <div class="container">
        <div class="two-col">
          <div>
            <p class="eyebrow">What is never requested</p>
            <h2 class="section-title" id="never-title">A short list of <em>nos.</em></h2>
            <p class="lede">Cove is deliberately not a “network-silent by default” product, so the honest privacy claim is the ledger above — not a vague promise that nothing ever leaves the device.</p>
          </div>
          <ul class="check-list check-list--cross">
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>No Google Fonts or other font CDN.</strong> All fonts are bundled in the extension and on this site.</span></li>
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>No analytics, tag manager, heatmap, session replay, or A/B testing endpoint.</strong></span></li>
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>No ad network, sponsored feed, or engagement ranking server.</strong></span></li>
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>No remote JavaScript, remote CSS, or remote audio.</strong> Focus Sound is synthesized with Web Audio; no audio files are bundled or fetched.</span></li>
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>No Cove sync endpoint, account, or hosted AI proxy.</strong> No default AI provider or model is ever contacted.</span></li>
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>No network requests from Cove Everywhere or the Welcome tour.</strong> Either can run with the network disconnected.</span></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="defaults-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Defaults and informed consent</p>
            <h2 class="section-title" id="defaults-title">On by default, and <em>easy to switch off.</em></h2>
            <p>On a fresh install the Welcome to Cove tour presents these defaults with per-feature switches. The tour itself makes no network request and can be replayed from Settings › General or the command palette.</p>
          </div>
        </div>
        <div class="two-col">
          <div class="card">
            <h3>Default network features</h3>
            <ul class="check-list">
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Discover:</strong> on — curated feeds, 3 public APIs, and article fetches.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>RSS widget:</strong> on, with a small starter feed list.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Weather:</strong> on, using an inferred initial location.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Live search suggestions:</strong> on (DuckDuckGo autocomplete).</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Favicon service:</strong> on.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Read-later metadata fetch:</strong> on when you save a page.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>GitHub update check:</strong> on in the installed extension, cached 6 hours, outside the Welcome tour switches.</span></li>
            </ul>
          </div>
          <div class="card">
            <h3>A network-minimal setup</h3>
            <ol class="check-list">
              <li>${icon('check', 'icon icon--sm', 16)}<span>Open <strong>Settings › Privacy &amp; Feeds</strong> and disable Discover and RSS.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>Open <strong>Settings › General</strong> and disable weather.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>Open <strong>Settings › Search</strong> and disable live suggestions and the favicon service.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>Keep Unsplash off and leave <strong>Cove Mind</strong> disabled.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>Use local wallpapers and the built-in sound engine, which never touch the network.</span></li>
            </ol>
            <p class="small muted mt-2"><strong>Note:</strong> the read-only GitHub release check has no in-product switch. It can be blocked at the network level. Settings includes a live in-session request ledger for transparency; it does not count the background GitHub check or browser-level requests and resets on reload.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="local-data" aria-labelledby="stored-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">What is stored on your device</p>
            <h2 class="section-title" id="stored-title">Local data, <em>named keys.</em></h2>
            <p>Rooms and Worlds are named local contexts inside <code>settings</code> (schema v${RELEASE.settingsSchema}). They are not cloud profiles. JSON backups use schema v${RELEASE.backupSchema} and never include the Cove Mind API key.</p>
          </div>
        </div>
        <div class="table-wrap" data-reveal>
          <table>
            <caption>Local storage map. Cove Everywhere uses <code>cove:</code>-prefixed localStorage keys and IndexedDB <code>cove_local_db</code> / <code>read_later</code> on its own origin.</caption>
            <thead><tr><th scope="col">Data</th><th scope="col">Location</th><th scope="col">Purpose</th></tr></thead>
            <tbody>
              ${storedRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section section--alt" id="permissions" aria-labelledby="permissions-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Browser permissions</p>
            <h2 class="section-title" id="permissions-title">Why each permission <em>is asked for.</em></h2>
            <p><code>&lt;all_urls&gt;</code> is broad because a custom RSS reader, article extractor, and optional focus blocker cannot know every site in advance. Cove does not inject a content script into every page and does not request <code>sessions</code> or <code>bookmarks</code>.</p>
          </div>
        </div>
        <div class="table-wrap" data-reveal>
          <table>
            <caption>Declared extension permissions in the Cove ${esc(RELEASE.version)} manifests.</caption>
            <thead><tr><th scope="col">Permission</th><th scope="col">Why Cove asks</th><th scope="col">What it enables</th></tr></thead>
            <tbody>
              ${permissionRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="cove-mind-title">
      <div class="container">
        <div class="two-col">
          <div>
            <p class="eyebrow">Optional AI</p>
            <h2 class="section-title" id="cove-mind-title">Cove Mind is off, <em>and yours to point.</em></h2>
            <p class="lede">Cove Mind is an optional AI bridge. No provider, model, API key, or hosted proxy ships with Cove. If you enable it and enter an OpenAI-compatible chat-completions endpoint, requests happen only when you explicitly run <strong>Summarize</strong>, <strong>Action checklist</strong>, or <strong>Questions</strong>.</p>
            <ul class="check-list mt-3">
              <li>${icon('shield', 'icon icon--sm', 16)}<span>The endpoint must be HTTPS or loopback HTTP (<code>localhost</code>, <code>127.0.0.1</code>, <code>::1</code>) with no credentials in the URL.</span></li>
              <li>${icon('shield', 'icon icon--sm', 16)}<span>Source text is capped at 12,000 characters and wrapped in untrusted-data markers.</span></li>
              <li>${icon('shield', 'icon icon--sm', 16)}<span>Notes are written only after you press <strong>Confirm write</strong>.</span></li>
              <li>${icon('shield', 'icon icon--sm', 16)}<span>An API key lives in memory and <code>sessionStorage</code> for the browser session and is never written to settings or backups.</span></li>
              <li>${icon('shield', 'icon icon--sm', 16)}<span>The endpoint operator’s privacy practices apply to requests you send there. Each request is counted in the session’s network ledger.</span></li>
            </ul>
          </div>
          <div class="card">
            <div class="card__icon">${icon('sparkles', 'icon icon--lg', 24)}</div>
            <h3>What a request contains</h3>
            <p>The selected source text (capped and wrapped), the task instruction, and the model name. If you entered an API key for the session, it is sent only as <code>Authorization: Bearer &lt;key&gt;</code>. No request runs in the background or at startup.</p>
            <div class="cmd mt-3">
              <div class="cmd__bar"><span>${icon('terminal', 'icon icon--sm', 14)} Request shape (conceptual)</span></div>
              <pre><code>POST &lt;your-endpoint&gt;/chat/completions
Authorization: Bearer &lt;session key, if set&gt;

{
  "model": "&lt;your model&gt;",
  "messages": [
    { "role": "system", "content": "&lt;task instructions&gt;" },
    { "role": "user", "content": "&lt;untrusted source, capped at 12,000 chars&gt;" }
  ]
}</code></pre>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="portability-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Portability, deletion, and this website</p>
            <h2 class="section-title" id="portability-title">Your data, <em>your copy.</em></h2>
          </div>
        </div>
        <div class="three-col">
          <article class="card">
            <h3>Export &amp; import</h3>
            <p><strong>Settings › Backup &amp; Updates</strong> exports a JSON file (backup schema v${RELEASE.backupSchema}) with settings (schema v${RELEASE.settingsSchema}), lists, sessions, captures, Read Later items and tags, feeds, countdowns, and smart memory. The Cove Mind API key is never included. Imports are validated and bounded; older backups migrate forward.</p>
          </article>
          <article class="card">
            <h3>Delete</h3>
            <p>Factory reset in <strong>Backup &amp; Updates</strong> clears Cove keys and IndexedDB stores. Closing the browser session removes the in-memory/<code>sessionStorage</code> Cove Mind key. Uninstalling removes extension storage; browser profile backups may keep copies until overwritten.</p>
          </article>
          <article class="card">
            <h3>This website</h3>
            <p>No cookies, no analytics, no fonts or scripts from third parties, and no network calls. The theme toggle stores one preference in <code>localStorage</code> (<code>cove-site-theme</code>), and the install wizard stores checklist progress (<code>cove-install-progress-v1</code>). Both stay in your browser. External links open GitHub, and downloads are served from this site. The site respects reduced motion and is built for keyboard navigation; automated axe scans are checks, not a formal WCAG audit.</p>
          </article>
        </div>
        <div class="callout mt-3">
          ${icon('book', 'icon', 19)}
          <p><strong>Everywhere companion:</strong> Cove Everywhere keeps its companion data in the PWA origin’s local storage, with no account, sync, or network requests. Use the Continuity tab to export or import <code>CoveFullExport</code> JSON, or clear the site data / local erase to delete it.</p>
        </div>
        <p class="small muted mt-3">Cove is a general-purpose productivity tool, not a service directed at children, and does not intentionally collect personal information. Because notes and saved articles can contain sensitive material, protect your browser profile with disk encryption and a screen lock. Material changes to the network surface update this page, the repository privacy policy, and the release notes. Last updated for Cove ${esc(RELEASE.version)} on ${esc(RELEASE.date)}.</p>
      </div>
    </section>`;

  return {
    slug: 'privacy',
    out: 'privacy/index.html',
    depth: 1,
    title: 'Privacy & Network Ledger — Cove',
    description:
      'Cove has no account, no analytics, and no Cove server. Read the complete network ledger, local storage map, permissions, defaults, and Cove Mind AI privacy controls.',
    ogTitle: 'Privacy — Cove’s complete network ledger',
    body,
    jsonLd: [
      webPageLd({
        path: 'privacy/',
        name: 'Privacy & Network Ledger — Cove',
        description:
          'Complete network ledger, local storage map, browser permissions, and AI privacy controls for Cove 1.0.0.',
        type: 'WebPage'
      }),
      breadcrumbLd([
        { name: 'Home', path: '' },
        { name: 'Privacy', path: 'privacy/' }
      ])
    ]
  };
}
