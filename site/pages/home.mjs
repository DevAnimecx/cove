import { SITE, RELEASE, METRICS, VERIFICATION } from '../data/facts.mjs';
import { FAQ } from '../data/faq.mjs';
import { esc, icon, jsonLdScript } from '../layout.mjs';
import { webSiteLd, personLd, softwareApplicationLd } from '../seo.mjs';

const GALLERY = [
  {
    src: 'newtab-dark.png',
    title: 'The new tab — Smoked Dark',
    caption: 'Clock, search, weather, focus, notes, and tab health in one calm Bento grid.',
    alt: 'Cove new tab in Smoked Dark theme with clock, search, weather, focus timer, notes, reading list, and tab triage'
  },
  {
    src: 'discover.png',
    title: 'Cove Discover',
    caption: '11 curated RSS/Atom feeds plus 3 keyless APIs, ranked on-device in a two-pane newsroom.',
    alt: 'Cove Discover showing topic filters and story cards from curated publisher feeds'
  },
  {
    src: 'focus.png',
    title: 'Focus Sanctuary',
    caption: 'Pomodoro, intentions, streaks, site blocker, and Focus Sound on one quiet stage.',
    alt: 'Cove Focus Sanctuary with a Pomodoro timer, current intention, and session history'
  },
  {
    src: 'sound-sanctuary.png',
    title: 'Sound Sanctuary',
    caption: 'Four modulation modes and six procedural textures, including Deep Brown Noise. No audio files.',
    alt: 'Cove Sound Sanctuary mixer with procedural textures, mode controls, and a live waveform'
  },
  {
    src: 'settings-studio.png',
    title: 'Settings Studio',
    caption: 'Twelve searchable sections, including Rooms, Worlds, Cove Mind, and Privacy & Feeds.',
    alt: 'Cove Settings Studio sidebar with twelve settings sections'
  },
  {
    src: 'newtab-light.png',
    title: 'Alabaster Light',
    caption: 'Frosted Light theme with the same local-first workspace and calm type.',
    alt: 'Cove new tab in Frosted Light theme with warm paper surfaces and deep slate ink'
  }
];

const FEATURES = [
  {
    span: 'span-7',
    icon: 'sun',
    tag: 'New in 1.0',
    tagClass: 'pill--accent',
    title: 'Stillwater, Rooms, and Layout 2.0',
    copy: 'Press 5 and the corners fall away. Stillwater centres a greeting, clock, search, and Room rail. Rooms remember visible cards, Quick Access groups, atmosphere, and Focus Sound mix. Every card can span columns and rows with Airy, Balanced, or Compact density.',
    chips: ['Press 5 for Stillwater', 'Starter Rooms: Plan · Read · Write', 'Up to 12 local Rooms'],
    extra: `<div class="mini-stage" aria-hidden="true">
      <div class="mini-stage__clock">09:41</div>
      <div class="mini-stage__row">
        <span class="mini-stage__room is-active">Plan</span>
        <span class="mini-stage__room">Read</span>
        <span class="mini-stage__room">Write</span>
      </div>
      <div class="mini-stage__search">Search the web or type a command…</div>
    </div>`
  },
  {
    span: 'span-5',
    icon: 'compass',
    tag: 'Local ranking',
    tagClass: 'pill--cobalt',
    title: 'A newsroom that lives on your device',
    copy: 'Discover pulls 11 curated RSS/Atom sources and 3 keyless APIs, ranks them with an on-device model and an 18-hour freshness half-life, and caches full articles for offline reading. No cloud feed account. No engagement algorithm.',
    chips: ['11 feeds + 3 APIs', '120 offline articles', 'Custom feeds']
  },
  {
    span: 'span-4',
    icon: 'layers',
    tag: 'Horizon M3',
    tagClass: '',
    title: 'Tabs that tidy themselves',
    copy: 'Workspace-aware triage finds duplicates, stale tabs, audible tabs, and unread updates. Group same-domain tabs per window, then save, rename, recapture, and restore scoped tab sessions.',
    chips: ['Updates filter', 'Domain groups', 'Scoped sessions']
  },
  {
    span: 'span-4',
    icon: 'timer',
    tag: 'Horizon M6',
    tagClass: '',
    title: 'Focus that closes the loop',
    copy: 'Focus Review rolls up seven days of sessions, minutes, active days, and intentions. Add reflection notes, repeat a sprint, and let explainable sound suggestions point to a mode you can dismiss for good.',
    chips: ['7-day review', 'Session notes', 'Deep Brown Noise']
  },
  {
    span: 'span-4',
    icon: 'inbox',
    tag: 'Horizon M4–M5',
    tagClass: '',
    title: 'Capture first, decide later',
    copy: 'Press C to collect a task, note, or link from anywhere — or right-click Capture to Cove. Press S for Sidekick, a read-only briefing of your Room, focus, inbox, reading, notes, and sessions with no invented scores.',
    chips: ['C for Quick Capture', 'S for Sidekick', 'Context-menu capture']
  },
  {
    span: 'span-4',
    icon: 'book',
    tag: 'Horizon M7',
    tagClass: '',
    title: 'A library, not a read-later graveyard',
    copy: 'Library merges Read Later with cached Discover articles. Search full text, tag saved pages locally, filter unread or offline copies, print, or export a clean standalone HTML file — all offline.',
    chips: ['Full-text search', 'Local tags', 'Print &amp; HTML export']
  },
  {
    span: 'span-4',
    icon: 'sparkles',
    tag: 'Off by default',
    tagClass: 'pill--amber',
    title: 'Cove Mind, only if you ask',
    copy: 'No provider, model, or API key ships with Cove. Connect your own OpenAI-compatible endpoint to summarize, build an action checklist, or ask questions about a page. Source text is wrapped as untrusted data, notes need confirmation, and the key stays in session storage.',
    chips: ['Your endpoint', 'Session-only API key', 'Confirm before writes']
  },
  {
    span: 'span-4',
    icon: 'globe',
    tag: 'Companion PWA',
    tagClass: 'pill--accent',
    title: 'Cove Everywhere, fully offline',
    copy: 'A separate installable PWA built from the same repository for Read Later, Notes, Quick Capture, and Continuity import/export. It makes zero network calls, needs no account, and uses the same validated backup format as the extension.',
    chips: ['No network calls', 'No extension APIs', 'Read Later · Notes']
  }
];

const TIMELINE = [
  {
    marker: 'M0',
    title: 'Platform reset',
    text: 'One bundle cap became split budgets: 140 KB initial new-tab path, 45 KB per lazy surface, 45 KB Everywhere entry, 10 KB background, 320 KB total. Heavy surfaces moved behind dynamic imports and migrations were centralized.'
  },
  {
    marker: 'M1',
    title: 'Stillwater, Rooms, and Layout 2.0',
    text: 'A reduced-chrome home stage, named local workspace contexts that remember cards and atmosphere, and explicit column/row spans with Airy, Balanced, and Compact density.'
  },
  {
    marker: 'M2',
    title: 'Studio — Worlds and Gallery',
    text: 'Named local scene and optics presets, five starter Worlds, up to 12 custom Worlds, and a lazy Studio Gallery for bundled 4K scenes, brightness, blur, auto-brightness, and chameleon accent.'
  },
  {
    marker: 'M3',
    title: 'Workspace and tabs',
    text: 'Live workspace summary, an Updates filter, per-window colored domain grouping, and scoped, editable, restorable tab sessions that never close your tabs.'
  },
  {
    marker: 'M4',
    title: 'Command and Quick Capture',
    text: 'Tasks, notes, and links captured locally from a shortcut, the context menu, or inline in the command palette — then converted into notes, Read Later, or checklists.'
  },
  {
    marker: 'M5',
    title: 'Sidekick',
    text: 'A read-only local briefing of the active Room, focus state, inbox, reading, notes, workspace, and sessions with plain handoffs. No network, no writes, no invented scores.'
  },
  {
    marker: 'M6',
    title: 'Focus Review and sound',
    text: 'A rolling seven-day review with notes, repeat sprint, and editable history; dismissible, explainable Focus Sound suggestions; and Deep Brown Noise as a sixth texture.'
  },
  {
    marker: 'M7',
    title: 'Library, reader, and optional Cove Mind',
    text: 'Library search and tags over Read Later and cached Discover stories, serif/sans typography, paper tones, print and HTML export, and an off-by-default, bring-your-own-endpoint AI bridge.'
  },
  {
    marker: 'M8',
    title: 'Welcome tour and Cove Everywhere',
    text: 'A first-run tour with per-feature network switches that can be replayed at any time, plus the separate installable offline PWA companion built to dist-everywhere/.'
  },
  {
    marker: '1.0',
    title: 'Calm dock, launch site, and the 2027 Edition',
    text: 'A single-column side dock with a lazy Tools panel, a refreshed documentation and SEO set, and this website with one-command install helpers. Version 1.0.0 — the Cove 2027 Edition.'
  }
];

export function renderHome(ctx) {
  const rel = './';
  const chromeZip = `downloads/${ctx.artifacts.chrome.filename}`;
  const firefoxZip = `downloads/${ctx.artifacts.firefox.filename}`;
  const galleryThumbs = GALLERY.map(
    (item, index) => `<button class="gallery__thumb" type="button" data-gallery-thumb aria-pressed="${index === 0}"
        data-src="${rel}assets/img/screenshots/${item.src}"
        data-full="${rel}assets/img/screenshots/${item.src}"
        data-alt="${esc(item.alt)}"
        data-title="${esc(item.title)}"
        data-caption="${esc(item.caption)}">
        <img src="${rel}assets/img/screenshots/${item.src}" width="74" height="48" alt="" loading="lazy">
        <span>${esc(item.title)}</span>
      </button>`
  ).join('\n        ');

  const first = GALLERY[0];
  const featureCards = FEATURES.map(
    (f, index) => `<article class="feature-card ${f.span}" data-reveal data-reveal-delay="${(index % 3) * 70}" data-spotlight>
        <div class="feature-card__top">
          <span class="card__icon">${icon(f.icon, 'icon icon--lg', 24)}</span>
          <span class="pill ${f.tagClass}">${f.tag}</span>
        </div>
        <h3>${f.title}</h3>
        <p>${f.copy}</p>
        ${f.extra || ''}
        <ul class="chips">${f.chips.map((chip) => `<li>${chip}</li>`).join('')}</ul>
      </article>`
  ).join('\n      ');

  const timeline = TIMELINE.map(
    (item, index) => `<li class="timeline__item" data-reveal data-reveal-delay="${(index % 2) * 60}">
        <span class="timeline__marker" aria-hidden="true">${item.marker}</span>
        <div class="timeline__body">
          <h3>${item.title} <span class="pill pill--quiet">Shipped in 1.0.0</span></h3>
          <p>${item.text}</p>
        </div>
      </li>`
  ).join('\n      ');

  const previewFaq = ['what-is-cove', 'free-open-source', 'telemetry', 'offline', 'ai', 'setup']
    .map((id) => FAQ.find((entry) => entry.id === id))
    .filter(Boolean)
    .map(
      (entry) => `<article class="faq-item" id="faq-${entry.id}">
          <h3>${esc(entry.q)}</h3>
          <p>${esc(entry.a)}</p>
        </article>`
    )
    .join('\n        ');

  const body = `
    <section class="hero" aria-labelledby="hero-title">
      <canvas class="horizon-canvas" data-horizon aria-hidden="true"></canvas>
      <div class="container hero__inner">
        <div class="hero__copy">
          <p class="hero__eyebrow"><span class="pill__dot" aria-hidden="true"></span><span><strong>Cove ${esc(RELEASE.version)} “${esc(RELEASE.codename)}”</strong> · ${esc(RELEASE.edition)}</span></p>
          <h1 class="hero__title" id="hero-title">
            <span>Your calm</span>
            <span><em>corner</em> of the web.</span>
          </h1>
          <p class="hero__lede">A local-first new tab for Chrome, Brave, Arc, Edge, Firefox, and Zen. Curated reading, an offline library, a workspace that remembers how you work, and focus tools — with no account, no analytics, and no Cove server.</p>
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="${chromeZip}" download>${icon('download', 'icon', 18)} Download for Chrome</a>
            <a class="btn btn--ghost btn--lg" href="install/">Install guide ${icon('arrowRight', 'icon icon--arrow', 18)}</a>
          </div>
          <ul class="hero__trust">
            <li>${icon('check', 'icon icon--sm', 16)} Apache-2.0, free forever</li>
            <li>${icon('check', 'icon icon--sm', 16)} No account or sync</li>
            <li>${icon('check', 'icon icon--sm', 16)} Manual install · 1.0.0</li>
          </ul>
          <a class="hero__cue" href="#what-is-cove">${icon('arrowDown', 'icon icon--sm', 15)} What is Cove?</a>
        </div>
        <div class="hero__stage" data-tilt>
          <div class="hero__glow" aria-hidden="true"></div>
          <div class="browser-frame">
            <div class="browser-frame__bar" aria-hidden="true">
              <span class="browser-dots"><i></i><i></i><i></i></span>
              <span class="browser-frame__url">New Tab — Cove</span>
            </div>
            <img src="${rel}assets/img/screenshots/newtab-dark.png" width="1600" height="1000" alt="Cove new tab in Smoked Dark theme: clock, search, weather, focus timer, notes, reading list, and tab triage in a calm Bento grid" fetchpriority="high">
          </div>
          <div class="hero__float hero__float--metric">
            ${icon('shield', 'icon', 20)}
            <span><strong>${METRICS.initialPath.value} KB</strong><span>initial path · limit ${METRICS.initialPath.limit}</span></span>
          </div>
          <div class="hero__float hero__float--edition">
            ${icon('sparkles', 'icon', 20)}
            <span><strong>2027 Edition</strong><span>Horizon · released ${esc(RELEASE.date)}</span></span>
          </div>
        </div>
      </div>
    </section>

    <section class="answer-band" id="what-is-cove" aria-label="Quick answer">
      <div class="container">
        <div class="answer-box" data-reveal>
          <span class="answer-box__label">Quick answer</span>
          <p><strong>Cove is a free, open-source, local-first browser new tab extension</strong> that replaces the default start page with a calm workspace, a curated RSS newsroom, an offline reader, and focus tools. No account. No analytics. No Cove server. Licensed Apache-2.0 for Chrome, Brave, Arc, Edge, Firefox 140+, and Zen.</p>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="proof-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Measured, not marketed</p>
            <h2 class="section-title" id="proof-title">Small on purpose. <em>Enforced in CI.</em></h2>
            <p class="lede">Cove caps its runtime code with split budgets. If a change pushes the initial path, a lazy surface, the Everywhere entry, the background worker, or total runtime over the line, the build fails.</p>
          </div>
          <a class="btn btn--soft" href="docs/#verify">Budget methodology ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
        </div>
        <div class="metrics">
          <article class="metric" data-reveal>
            <div class="metric__value"><span data-count="${METRICS.initialPath.value}" data-decimals="1">${METRICS.initialPath.value}</span><small>${METRICS.initialPath.unit}</small></div>
            <p class="metric__label">${METRICS.initialPath.label}</p>
            <p class="metric__note">${METRICS.initialPath.note} · limit ${METRICS.initialPath.limit}</p>
            <progress class="meter" value="139.3" max="140" aria-label="Initial new-tab path: 139.3 KB of a 140 KB limit">139.3 KB of 140 KB</progress>
          </article>
          <article class="metric" data-reveal data-reveal-delay="70">
            <div class="metric__value"><span data-count="${METRICS.largestLazy.value}" data-decimals="1">${METRICS.largestLazy.value}</span><small>${METRICS.largestLazy.unit}</small></div>
            <p class="metric__label">${METRICS.largestLazy.label}</p>
            <p class="metric__note">${METRICS.largestLazy.note} · limit ${METRICS.largestLazy.limit}</p>
            <progress class="meter" value="30" max="45" aria-label="Largest lazy surface: 30.0 KB of a 45 KB limit">30.0 KB of 45 KB</progress>
          </article>
          <article class="metric" data-reveal data-reveal-delay="140">
            <div class="metric__value"><span data-count="${METRICS.everywhereEntry.value}" data-decimals="1">${METRICS.everywhereEntry.value}</span><small>${METRICS.everywhereEntry.unit}</small></div>
            <p class="metric__label">${METRICS.everywhereEntry.label}</p>
            <p class="metric__note">${METRICS.everywhereEntry.note} · limit ${METRICS.everywhereEntry.limit}</p>
            <progress class="meter" value="41.6" max="45" aria-label="Everywhere entry: 41.6 KB of a 45 KB limit">41.6 KB of 45 KB</progress>
          </article>
          <article class="metric" data-reveal data-reveal-delay="210">
            <div class="metric__value"><span data-count="${METRICS.background.value}" data-decimals="1">${METRICS.background.value}</span><small>${METRICS.background.unit}</small></div>
            <p class="metric__label">${METRICS.background.label}</p>
            <p class="metric__note">${METRICS.background.note} · limit ${METRICS.background.limit}</p>
            <progress class="meter" value="1.7" max="10" aria-label="Background worker: 1.7 KB of a 10 KB limit">1.7 KB of 10 KB</progress>
          </article>
          <article class="metric" data-reveal data-reveal-delay="280">
            <div class="metric__value"><span data-count="${METRICS.totalRuntime.value}" data-decimals="1">${METRICS.totalRuntime.value}</span><small>${METRICS.totalRuntime.unit}</small></div>
            <p class="metric__label">${METRICS.totalRuntime.label}</p>
            <p class="metric__note">${METRICS.totalRuntime.note} · limit ${METRICS.totalRuntime.limit}</p>
            <progress class="meter" value="289.2" max="320" aria-label="Total runtime: 289.2 KB of a 320 KB limit">289.2 KB of 320 KB</progress>
          </article>
        </div>
        <p class="small muted mt-2">Gzipped JavaScript + CSS on the 1.0.0 release build. Runtime weight only — eight local wallpapers and five bundled fonts ship inside the archive and make no network requests.</p>
      </div>
    </section>

    <section class="section section--alt" id="features" aria-labelledby="features-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Everything in one quiet surface</p>
            <h2 class="section-title" id="features-title">One new tab. <em>A whole room.</em></h2>
            <p>Cove 1.0 Horizon brings reading, tabs, capture, focus, and atmosphere together — then gets out of the way. Every heavy surface lazy-loads only when you open it.</p>
          </div>
          <a class="btn btn--soft" href="changelog/">Read the 1.0 notes ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
        </div>
        <div class="bento">
          ${featureCards}
        </div>
      </div>
    </section>

    <section class="section" id="horizon" aria-labelledby="horizon-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">The Horizon program</p>
            <h2 class="section-title" id="horizon-title">Nine milestones. <em>One release.</em></h2>
            <p>Horizon ran from a platform reset to a separate offline companion. Everything below shipped in Cove 1.0.0 — nothing here is a maybe.</p>
          </div>
        </div>
        <ol class="timeline">
          ${timeline}
        </ol>
      </div>
    </section>

    <section class="section section--alt" id="screenshots" aria-labelledby="screenshots-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Real screenshots</p>
            <h2 class="section-title" id="screenshots-title">See it before <em>you load it.</em></h2>
            <p>Captured from the real build — no composited features, no fake data. Choose a surface to preview it larger.</p>
          </div>
        </div>
        <div class="gallery" data-gallery>
          <div class="gallery__main">
            <figure class="gallery__frame">
              <div class="browser-frame__bar" aria-hidden="true">
                <span class="browser-dots"><i></i><i></i><i></i></span>
                <span class="browser-frame__url">Cove — preview</span>
              </div>
              <img class="gallery__shot" data-gallery-image src="${rel}assets/img/screenshots/${first.src}" width="1600" height="1000" alt="${esc(first.alt)}">
              <figcaption class="gallery__caption">
                <div>
                  <strong data-gallery-title>${esc(first.title)}</strong>
                  <div class="small muted" data-gallery-caption>${esc(first.caption)}</div>
                </div>
                <button class="btn btn--ghost btn--sm" type="button" data-gallery-expand data-full="${rel}assets/img/screenshots/${first.src}" aria-label="Enlarge screenshot">Expand ${icon('arrowUpRight', 'icon icon--sm', 15)}</button>
              </figcaption>
            </figure>
          </div>
          <div class="gallery__thumbs" role="group" aria-label="Screenshot gallery">
            ${galleryThumbs}
          </div>
        </div>
      </div>
    </section>

    <dialog class="lightbox" data-lightbox aria-labelledby="lightbox-title">
      <div class="lightbox__bar">
        <span id="lightbox-title" data-lightbox-title>Screenshot preview</span>
        <button class="icon-btn" type="button" data-lightbox-close aria-label="Close screenshot preview">${icon('close', 'icon icon--sm', 18)}</button>
      </div>
      <img class="lightbox__img" data-lightbox-image src="${rel}assets/img/screenshots/${first.src}" alt="${esc(first.alt)}">
      <p class="lightbox__caption" data-lightbox-caption>${esc(first.caption)}</p>
    </dialog>

    <section class="section" id="privacy" aria-labelledby="privacy-title">
      <div class="container">
        <div class="privacy-band" data-reveal>
          <div class="privacy-band__grid">
            <div>
              <p class="eyebrow">Privacy, in plain words</p>
              <h2 class="section-title" id="privacy-title">Local-first is a <em>ledger</em>, not a slogan.</h2>
              <p class="lede">Cove is not network-silent: Discover, RSS, weather, favicons, and search suggestions are on by default and each can be switched off. Every destination is listed. Nothing is hidden behind “we may share data with partners.”</p>
              <div class="hero__actions hero__actions--tight">
                <a class="btn btn--primary" href="privacy/">Read the network ledger ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
                <a class="btn btn--ghost" href="${SITE.privacyPolicy}" rel="noopener">Privacy policy ${icon('external', 'icon icon--sm', 15)}</a>
              </div>
            </div>
            <ul class="privacy-pillars">
              <li>${icon('lock', 'icon', 19)}<span><strong>No account. No sync service.</strong>Notes, tabs, rooms, worlds, and reading lists live in your browser profile.</span></li>
              <li>${icon('shield', 'icon', 19)}<span><strong>No analytics, telemetry, ads, or session replay.</strong>Zero tracking SDKs in the extension and on this website.</span></li>
              <li>${icon('globe', 'icon', 19)}<span><strong>No Cove server. No hosted AI proxy.</strong>Discover talks straight to publishers and public APIs; Cove Mind talks only to the endpoint you choose.</span></li>
              <li>${icon('book', 'icon', 19)}<span><strong>Offline when it matters.</strong>Up to 120 full articles in IndexedDB, a fully local Library, and an offline Everywhere PWA.</span></li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="verify-title">
      <div class="container">
        <div class="two-col">
          <div data-reveal>
            <p class="eyebrow">Open source, open checks</p>
            <h2 class="section-title" id="verify-title">Trust comes from <em>reproducible checks.</em></h2>
            <p class="lede">The suite runs against offline fixtures with an external-host guard. Automated accessibility scans use axe — they are checks, not a formal WCAG audit.</p>
            <div class="metrics metrics--2">
              <div class="metric"><div class="metric__value">${VERIFICATION.unitTests}</div><p class="metric__label">Unit tests</p><p class="metric__note">across ${VERIFICATION.unitFiles} files</p></div>
              <div class="metric"><div class="metric__value">${VERIFICATION.e2eTests}</div><p class="metric__label">Playwright E2E &amp; axe tests</p><p class="metric__note">plus ${VERIFICATION.visualBaselines} visual baselines</p></div>
              <div class="metric"><div class="metric__value">${VERIFICATION.coreAudits}</div><p class="metric__label">Core integration audits</p><p class="metric__note">MV3 CSP · lazy registry · Everywhere</p></div>
              <div class="metric"><div class="metric__value">${VERIFICATION.playwrightTotal}</div><p class="metric__label">Total Playwright tests</p><p class="metric__note">41 E2E/axe + 6 @visual</p></div>
            </div>
          </div>
          <div data-reveal data-reveal-delay="100">
            <div class="cmd">
              <div class="cmd__bar">
                <span>${icon('terminal', 'icon icon--sm', 14)} Verify a checkout</span>
                <button class="copy-btn" type="button" data-copy-target="#home-verify-cmd" data-copy-label><span data-copy-label>Copy</span></button>
              </div>
              <pre><code id="home-verify-cmd">git clone https://github.com/DevAnimecx/cove.git
cd cove
npm ci
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run verify</code></pre>
            </div>
            <div class="card mt-2">
              <div class="card__icon">${icon('code', 'icon icon--lg', 24)}</div>
              <h3>Build the whole release yourself</h3>
              <p>The source archive includes the Svelte 5 extension, the Everywhere PWA sources, the browser test harness, and this website's static builder. Chrome and Firefox packages come from the same source; Everywhere builds to a separate output and never enters the extension archive.</p>
              <a class="card__more" href="docs/#build">Build and verification docs ${icon('arrowRight', 'icon icon--sm', 14)}</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--alt" id="install" aria-labelledby="install-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Easy install</p>
            <h2 class="section-title" id="install-title">Two minutes. <em>No store account.</em></h2>
            <p>Cove 1.0.0 is distributed as signed-by-checksum archives you load yourself. Download the archive for your browser, unzip it once, and keep the folder.</p>
          </div>
        </div>
        <div class="install-strip">
          <article class="step-card" data-reveal>
            <span class="step-card__num">1</span>
            <h3>Download &amp; unzip</h3>
            <p>Pick the Chrome or Firefox archive below, or copy the one-line command on the install page. It unpacks into a permanent <code>Cove-Extension</code> folder.</p>
          </article>
          <article class="step-card" data-reveal data-reveal-delay="70">
            <span class="step-card__num">2</span>
            <h3>Load it once</h3>
            <p>Open your browser's extensions page, enable Developer mode, choose <strong>Load unpacked</strong>, and select the folder. Firefox and Zen load via <code>about:debugging</code>.</p>
          </article>
          <article class="step-card" data-reveal data-reveal-delay="140">
            <span class="step-card__num">3</span>
            <h3>Make it yours</h3>
            <p>Open a new tab. The Welcome tour explains the five network defaults with switches, and you can replay it any time from Settings or the command palette.</p>
          </article>
        </div>
        <div class="install-downloads">
          <a class="btn btn--primary btn--lg" href="${chromeZip}" download>${icon('download', 'icon', 18)} Chrome, Brave, Arc, Edge ZIP</a>
          <a class="btn btn--ghost btn--lg" href="${firefoxZip}" download>${icon('download', 'icon', 18)} Firefox 140+ / Zen ZIP</a>
          <a class="btn btn--soft btn--lg" href="install/">Open the install wizard ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
        </div>
        <p class="small muted mt-2">Version ${esc(RELEASE.version)} · released ${esc(RELEASE.dateLabel)} · not on the Chrome Web Store or Firefox Add-ons yet. Every archive is listed with SHA-256 checksums on the <a href="install/#verify">install page</a>.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="faq-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Straight answers</p>
            <h2 class="section-title" id="faq-title">Questions, answered <em>without spin.</em></h2>
            <p>The same answers power the FAQ structured data and <a href="llms.txt">llms.txt</a>, so people and AI assistants quote the same facts.</p>
          </div>
          <a class="btn btn--soft" href="faq/">All ${FAQ.length} answers ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
        </div>
        <div class="faq-list">
          ${previewFaq}
        </div>
      </div>
    </section>

    <section class="cta-final" aria-labelledby="cta-title">
      <canvas class="horizon-canvas" data-horizon aria-hidden="true"></canvas>
      <div class="container">
        <p class="eyebrow eyebrow--center">Cove 1.0 “Horizon” · 2027 Edition</p>
        <h2 id="cta-title">Bring calm to <em>your new tab.</em></h2>
        <p>Free, open source, and local-first. Download the 1.0.0 archive, load it once, and make the first three seconds of every browsing session quieter.</p>
        <div class="cta-final__actions">
          <a class="btn btn--primary btn--lg" href="install/">${icon('download', 'icon', 18)} Install Cove 1.0.0</a>
          <a class="btn btn--ghost btn--lg" href="${SITE.repo}" rel="noopener">${icon('github', 'icon', 18)} Star on GitHub</a>
        </div>
        <p class="cta-final__note">Apache-2.0 · No account · No analytics · Manual install · SHA-256 checksums published</p>
      </div>
    </section>`;

  return {
    slug: 'home',
    out: 'index.html',
    depth: 0,
    title: 'Cove — Calm, local-first new tab, reader & focus tools',
    description:
      'Cove is a free, open-source, local-first browser new tab for Chrome and Firefox: curated RSS reading, an offline Library, Rooms, focus tools, procedural sound, and no account or analytics.',
    body,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@graph': [webSiteLd(), personLd(), softwareApplicationLd()]
      }
    ]
  };
}
