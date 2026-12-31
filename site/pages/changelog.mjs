import { SITE, RELEASE, METRICS, VERIFICATION } from '../data/facts.mjs';
import { esc, icon } from '../layout.mjs';
import { breadcrumbLd, webPageLd } from '../seo.mjs';

const RELEASE_BLOCKS = [
  {
    icon: 'shield',
    title: 'Platform reset & split budgets',
    items: [
      '<strong>Five enforced budgets:</strong> 140 KB initial new-tab path, 45 KB per lazy surface, 45 KB Everywhere entry, 10 KB background worker, and 320 KB total runtime.',
      `<strong>Measured ${esc(RELEASE.version)} build:</strong> ${METRICS.initialPath.value} KB initial, ${METRICS.largestLazy.value} KB largest lazy surface (Settings Studio), ${METRICS.everywhereEntry.value} KB Everywhere entry, ${METRICS.background.value} KB background, ${METRICS.totalRuntime.value} KB total runtime including Everywhere.`,
      '<strong>Heavy surfaces lazy-load:</strong> Discover, Settings Studio, Command Palette, Smart Engine Inspector, Sound Sanctuary, Cove News reader, Tab Sessions, Edit Layout, Focus Review, Library, Cove Mind, Onboarding, Quick Capture, Sidekick, Studio Gallery, and the dock’s Tools panel.',
      '<strong>Centralised migrations:</strong> settings schema <strong>v11</strong>, backup schema <strong>v8</strong>, Smart Engine memory v4, with sanitizer coverage for hostile or malformed imports.'
    ]
  },
  {
    icon: 'sun',
    title: 'A calmer workspace',
    items: [
      '<strong>Stillwater home stage</strong> (<kbd>5</kbd>): reduced chrome with centred greeting, clock, date, search, and Room switcher rail.',
      '<strong>Rooms:</strong> named local workspace contexts (Plan, Read, and Write starters; up to 12) remembering visible cards, Quick Access groups, atmosphere, and Focus Sound mix. Press <kbd>R</kbd> to cycle.',
      '<strong>Layout 2.0:</strong> per-card column spans (1–6) and row spans (1–3) with Airy, Balanced, and Compact density.',
      '<strong>Worlds &amp; Studio Gallery:</strong> five read-only starter Worlds, up to 12 custom Worlds, eight bundled 4K scenes, and a lazy Gallery for scene, brightness, blur, auto-brightness, and chameleon accent.'
    ]
  },
  {
    icon: 'layers',
    title: 'Tabs, capture, and Sidekick',
    items: [
      '<strong>Workspace-aware triage:</strong> live tab/window/group summary, an Updates filter with Open first, and per-window coloured domain grouping that leaves pinned and already-grouped tabs alone.',
      '<strong>Tab Sessions:</strong> save this window or all windows without closing tabs, paste validated URLs, inline rename, recapture, two-step delete, and restore into a focused window.',
      '<strong>Quick Capture:</strong> local tasks, notes, and links from <kbd>C</kbd>, the right-click <strong>Capture to Cove</strong> menu, or inline <code>todo:</code> / <code>link:</code> palette capture.',
      '<strong>Sidekick:</strong> press <kbd>S</kbd> for a read-only local briefing of Room, focus, inbox, reading, notes, workspace, and sessions — no network, no writes, no invented scores.'
    ]
  },
  {
    icon: 'timer',
    title: 'Focus Review &amp; sound',
    items: [
      '<strong>Focus Review:</strong> a rolling seven-day summary of sessions, minutes, active days, average session, and top intentions, with per-session reflection notes, repeat sprint, and confirmed session deletion.',
      '<strong>Explainable sound suggestions:</strong> each suggested Focus Sound mode states its reason and can be dismissed permanently until the basis changes.',
      '<strong>Deep Brown Noise:</strong> the sixth procedural texture joins rain, café room tone, velvet noise, waves, and pine wind across four modulation modes.',
      '<strong>No audio files and no medical claims:</strong> Focus Sound is a procedural Web Audio synthesiser and aesthetic tool, not a medical device.'
    ]
  },
  {
    icon: 'book',
    title: 'Library, reader &amp; optional Cove Mind',
    items: [
      '<strong>Library:</strong> merges Read Later with cached Discover articles, with full-text search and snippets, local tags and unread filters, offline badges, open-in-reader, print, standalone HTML export, and confirmed removal.',
      '<strong>Reader typography:</strong> serif or sans, three text sizes, and Glass, Paper, or Night tones, plus Print and Export HTML from the reader.',
      '<strong>Cove Mind — off by default:</strong> bring your own OpenAI-compatible endpoint (HTTPS or loopback HTTP); no provider, model, or key ships. Source text is capped at 12,000 characters and wrapped as untrusted data; notes require <strong>Confirm write</strong>; the API key lives only in session storage and never in settings or backups.'
    ]
  },
  {
    icon: 'globe',
    title: 'Onboarding, Everywhere, dock &amp; launch site',
    items: [
      '<strong>Welcome to Cove:</strong> a first-run tour with per-feature network switches and a replay command; the tour makes no network request.',
      '<strong>Cove Everywhere:</strong> a separate installable offline PWA built to <code>dist-everywhere/</code> for Read Later, Notes, Quick Capture, and Continuity JSON import/export — zero network calls, no extension APIs, never inside the extension archive.',
      '<strong>Cleaner side dock:</strong> one column of stage buttons plus Tools, Settings, and a lazy-loaded <strong>Cove tools</strong> panel (2.6 KB) with keyboard navigation and focus restore.',
      `<strong>2027 Edition website &amp; trust:</strong> a new local-assets-only static site with install wizard, network ledger, docs hub, FAQ, structured data, sitemap, feed, <code>llms.txt</code>, and launch effects with reduced-motion support. Verification: ${VERIFICATION.unitTests} unit tests across ${VERIFICATION.unitFiles} files, ${VERIFICATION.coreAudits} core audits, ${VERIFICATION.e2eTests} E2E/axe tests, ${VERIFICATION.visualBaselines} visual baselines, and new site tests.`
    ]
  }
];

export function renderChangelog(ctx) {
  const rel = '../';
  const { artifacts } = ctx;
  const chrome = artifacts.chrome;
  const firefox = artifacts.firefox;
  const source = artifacts.source;

  const blocks = RELEASE_BLOCKS.map(
    (block) => `<article class="release-block">
            <h3>${icon(block.icon, 'icon', 18)} ${block.title}</h3>
            <ul>${block.items.map((item) => `<li>${item}</li>`).join('')}</ul>
          </article>`
  ).join('\n          ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb">
          <ol class="breadcrumbs">
            <li><a href="${rel}">Home</a></li>
            <li aria-current="page">Changelog</li>
          </ol>
        </nav>
        <div class="page-hero__inner">
          <div>
            <p class="eyebrow">Release notes · 2027 Edition</p>
            <h1>Every change, <em>on the record.</em></h1>
            <p class="lede">Cove ${esc(RELEASE.version)} “${esc(RELEASE.codename)}” is the first stable release: the complete Horizon program, the 2027 Edition website, and a release pipeline that checks its own claims.</p>
          </div>
          <div class="page-hero__aside">
            <div class="callout">
              ${icon('github', 'icon', 19)}
              <p><strong>Canonical source:</strong> <a href="${SITE.changelog}" rel="noopener">CHANGELOG.md</a> in the repository carries the full history. This page highlights the current release and recent milestones.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="v1-title">
      <div class="container">
        <article class="release-hero" data-reveal>
          <div class="release-hero__meta">
            <span class="pill pill--accent"><span class="pill__dot" aria-hidden="true"></span> Latest stable</span>
            <span class="pill pill--cobalt">v${esc(RELEASE.version)}</span>
            <span class="pill">2027 Edition</span>
            <span class="pill pill--quiet">${esc(RELEASE.dateLabel)}</span>
          </div>
          <h2 id="v1-title">Cove 1.0 “Horizon”</h2>
          <p class="lede">Nine Horizon milestones, one release. A quieter workspace that remembers how you work, tabs that tidy themselves, an offline reading library, focus tools that close the loop, and optional AI only when you bring your own endpoint.</p>
          <div class="release-hero__actions">
            <a class="btn btn--primary" href="${rel}downloads/${esc(chrome.filename)}" download>${icon('download', 'icon', 18)} Chrome, Brave, Arc, Edge</a>
            <a class="btn btn--ghost" href="${rel}downloads/${esc(firefox.filename)}" download>${icon('download', 'icon', 18)} Firefox 140+ &amp; Zen</a>
            <a class="btn btn--soft" href="${SITE.latestRelease}" rel="noopener">GitHub Release ${icon('arrowUpRight', 'icon icon--sm', 15)}</a>
          </div>
          <div class="release-grid">
          ${blocks}
          </div>
        </article>

        <div class="callout mt-3">
          ${icon('arrowRight', 'icon', 19)}
          <p><strong>Upgrading from 0.1.3:</strong> export a JSON backup from Settings › Backup &amp; Updates (optional but recommended), unzip the ${esc(RELEASE.version)} archive over your existing <code>Cove-Extension</code> folder, then press <strong>Reload</strong> on the extensions page. Settings migrate forward to schema v${esc(RELEASE.settingsSchema)} and older backups import cleanly. The full archive also includes the source ZIP (${esc(source.filename)}) and SHA-256 checksums.</p>
        </div>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="older-title">
      <div class="container container--narrow">
        <div class="section-head">
          <div>
            <p class="eyebrow">Earlier releases</p>
            <h2 class="section-title" id="older-title">How Cove got <em>here.</em></h2>
            <p>Short summaries of the pre-1.0 tags. See <a href="${SITE.changelog}" rel="noopener">CHANGELOG.md</a> for every entry, including the initial 0.1.0 release.</p>
          </div>
        </div>
        <div class="release-older">
          <article class="release-minor">
            <div>
              <strong>0.1.3</strong> <span class="pill pill--quiet">2026-10-28</span>
              <p class="small muted mt-1 mb-0">Search provider studio with one-click presets, bang aliases and suffix bangs, custom HTTPS provider editing, and local instant answers. Terser minification measured runtime at 166.2 KB (141.0 KB JS + 25.2 KB CSS) inside the 170 KB budget. Audio copy rebranded to Focus Sound with wellness claims removed. Wikipedia search URL and suggestion validation fixed.</p>
            </div>
          </article>
          <article class="release-minor">
            <div>
              <strong>0.1.2</strong> <span class="pill pill--quiet">2026-10-28</span>
              <p class="small muted mt-1 mb-0">GitHub release update checker with a six-hour cache and guided download-and-reload flow; canonical <code>releases/latest/download/&lt;asset&gt;</code> ZIP names; sanitising <code>SafeHtml</code> component replaced app-level <code>{@html}</code>; Firefox minimum raised to 140 desktop / 142 Android with <code>data_collection_permissions.required: ["none"]</code>.</p>
            </div>
          </article>
          <article class="release-minor">
            <div>
              <strong>0.1.1</strong> <span class="pill pill--quiet">2026-10-27</span>
              <p class="small muted mt-1 mb-0">The first public feature build: Midnight Cobalt dark theme, two-pane Cove Discover with IndexedDB feed and article cache, Story Brief and clean Cove News reader, procedural Web Audio sound engine, on-device Smart Engine, four bundled font pairings, and a searchable Settings Studio. Followed by the docs suite, release verifier, version sync, and the first 170 KB budget check.</p>
            </div>
          </article>
        </div>
        <div class="cta-final__actions mt-3">
          <a class="btn btn--ghost" href="${SITE.releases}" rel="noopener">All GitHub releases ${icon('external', 'icon icon--sm', 15)}</a>
          <a class="btn btn--soft" href="${rel}install/">Install ${esc(RELEASE.version)} ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
        </div>
      </div>
    </section>`;

  return {
    slug: 'changelog',
    out: 'changelog/index.html',
    depth: 1,
    title: 'Changelog — Cove 1.0 “Horizon” (2027 Edition)',
    description:
      'Cove 1.0 “Horizon” release notes: split budgets, Stillwater, Rooms, Layout 2.0, Worlds, tab sessions, Quick Capture, Sidekick, Focus Review, Library, optional Cove Mind, Everywhere PWA, cleaner dock, 2027 website, and test counts.',
    ogTitle: 'Cove 1.0 “Horizon” — release notes',
    body,
    jsonLd: [
      webPageLd({
        path: 'changelog/',
        name: 'Changelog — Cove 1.0 “Horizon” (2027 Edition)',
        description:
          'Release notes for Cove 1.0.0, the Horizon release and 2027 Edition, with summaries of earlier 0.1.x releases.',
        type: 'WebPage'
      }),
      breadcrumbLd([
        { name: 'Home', path: '' },
        { name: 'Changelog', path: 'changelog/' }
      ])
    ]
  };
}
