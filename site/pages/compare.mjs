import { SITE, RELEASE } from '../data/facts.mjs';
import { esc, icon } from '../layout.mjs';
import { breadcrumbLd, webPageLd } from '../seo.mjs';

const ROWS = [
  ['Primary job', 'Calm workspace + reading + focus', 'Search and content portal', 'Wallpaper and widgets', 'Feed inbox', 'Timer and sound'],
  ['Account required', '<span class="yes">No</span>', '<span class="yes">No</span>', 'Usually no', 'Usually yes', 'Usually yes'],
  ['Local-first data', '<span class="yes">Yes</span>', 'N/A', 'Mostly', '<span class="no">No, cloud sync</span>', 'Varies'],
  ['Ads in the surface', '<span class="yes">No</span>', 'Often', 'Plan-dependent', 'Plan-dependent', '<span class="yes">No</span>'],
  ['RSS aggregation', '<span class="yes">Yes — 11 curated + 3 APIs + custom</span>', '<span class="no">No</span>', 'Rare', '<span class="yes">Yes</span>', '<span class="no">No</span>'],
  ['Clean article reader', '<span class="yes">Yes — local extraction, typography, print, export</span>', '<span class="no">No</span>', 'Rare', 'Usually paid', '<span class="no">No</span>'],
  ['Offline article cache', '<span class="yes">Yes — up to 120 + local Library</span>', '<span class="no">No</span>', '<span class="no">No</span>', 'Plan-dependent', '<span class="no">No</span>'],
  ['Local tags and full-text search', '<span class="yes">Yes — Read Later tags, Library search</span>', '<span class="no">No</span>', '<span class="no">No</span>', 'Usually paid', '<span class="no">No</span>'],
  ['Procedural audio', '<span class="yes">Yes — 4 modes, 6 textures, no audio files</span>', '<span class="no">No</span>', 'Loops or none', '<span class="no">No</span>', 'Usually loops'],
  ['Focus timer', '<span class="yes">Yes — with weekly Focus Review</span>', '<span class="no">No</span>', 'Sometimes', '<span class="no">No</span>', '<span class="yes">Yes</span>'],
  ['Tab triage and sessions', '<span class="yes">Yes</span>', '<span class="no">No</span>', 'Rare', '<span class="no">No</span>', '<span class="no">No</span>'],
  ['Optional AI', '<span class="yes">Off by default — bring your own endpoint</span>', 'Varies', 'Rare', 'Plan-dependent', '<span class="no">No</span>'],
  ['Offline companion', '<span class="yes">Yes — Everywhere PWA for reading, capture, notes</span>', 'N/A', '<span class="no">No</span>', 'Plan-dependent', '<span class="no">No</span>'],
  ['Open source', '<span class="yes">Yes — Apache-2.0</span>', '<span class="no">No</span>', 'Rare', '<span class="no">No</span>', 'Rare'],
  ['Telemetry', '<span class="yes">None from Cove</span>', 'Varies', 'Varies', 'Varies', 'Varies'],
  ['Price', '<span class="yes">Free</span>', 'Free, ad-supported', 'Free + paid tiers', 'Free + paid tiers', 'Subscription']
];

const WEAKER = [
  ['Feed power features', 'No per-source rules; Library full-text search covers only Read Later and locally cached articles', 'A mature RSS service'],
  ['Sync', 'Manual JSON backup/export-import; no automatic sync', 'A cloud reader with multi-device sync'],
  ['Mobile', 'No native app; Everywhere is an installable PWA companion for reading, capture, and notes (not a new-tab override or sync service)', 'A native or web reading app'],
  ['Audio library', 'Four synthesized modes and six textures; sounds synthetic by design', 'A produced music or ambient library'],
  ['AI assistant', 'Optional bring-your-own-endpoint Cove Mind, off by default, three tasks', 'Integrated assistants with bundled models'],
  ['Team collaboration', 'None', 'Shared workspace tools'],
  ['Store distribution', `Manual install in ${RELEASE.version}; not on the Chrome Web Store or Firefox Add-ons`, 'Products with store listings'],
  ['Accessibility certification', 'No formal WCAG audit — automated axe checks and documented keyboard work only', 'Audited productivity software'],
  ['Language coverage', 'Five locales with partial copy and English fallback', 'Fully localized products']
];

export function renderCompare(ctx) {
  const rel = '../';
  const rows = ROWS.map(
    ([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
  ).join('\n              ');
  const weakerRows = WEAKER.map(
    ([area, cove, better]) => `<tr><th scope="row">${area}</th><td>${cove}</td><td>${better}</td></tr>`
  ).join('\n              ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb">
          <ol class="breadcrumbs">
            <li><a href="${rel}">Home</a></li>
            <li aria-current="page">Compare</li>
          </ol>
        </nav>
        <div class="page-hero__inner">
          <div>
            <p class="eyebrow">Comparison · Cove ${esc(RELEASE.version)}</p>
            <h1>Cove vs. the <em>usual new tab.</em></h1>
            <p class="lede">Cove sits where a new tab, a reading app, and a focus tool overlap. This page compares categories — not brand checklists — and says plainly where Cove is the weaker choice.</p>
          </div>
          <div class="page-hero__aside">
            <div class="callout">
              ${icon('book', 'icon', 19)}
              <p><strong>Methodology:</strong> qualitative and based on the surfaces described in this repository. It is not a benchmark, security audit, or legal review. Products change; verify current features and pricing with each vendor.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="answer-title">
      <div class="container">
        <div class="answer-box" data-reveal>
          <span class="answer-box__label">Quick answer</span>
          <p><strong>Cove is a free, local-first alternative for people who want a calm new tab with a real RSS newsroom, offline reading library, and focus tools in one place — without an account, ads, or telemetry.</strong> It is not a cloud RSS service, a produced music library, or a team collaboration tool. If you need automatic multi-device sync, a mature feed-power-user suite, or formal accessibility certification, another category of product fits better.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="table-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">At a glance</p>
            <h2 class="section-title" id="table-title">Categories, <em>not scorecards.</em></h2>
            <p>Rows describe typical category behaviour. “Usually”, “rare”, and “varies” are deliberate: individual products differ and change.</p>
          </div>
        </div>
        <div class="table-wrap" data-reveal>
          <table class="table--compare">
            <caption>Cove ${esc(RELEASE.version)} compared with typical products in adjacent categories.</caption>
            <thead>
              <tr>
                <th scope="col"></th>
                <th scope="col">Cove ${esc(RELEASE.version)}</th>
                <th scope="col">Default browser new tab</th>
                <th scope="col">Wallpaper / dashboard extension</th>
                <th scope="col">Cloud RSS reader</th>
                <th scope="col">Dedicated focus app</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="different-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">What Cove does differently</p>
            <h2 class="section-title" id="different-title">Five design <em>choices.</em></h2>
          </div>
        </div>
        <div class="two-col">
          <article class="card" data-reveal>
            <div class="card__icon">${icon('layers', 'icon icon--lg', 24)}</div>
            <h3>One surface, local state</h3>
            <p>Most alternatives split the job across a new tab, a reader, and a focus app. Cove keeps the workspace, reading queue, tab sessions, and focus state in one extension with one local store. That reduces account sprawl and makes offline behaviour simpler.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="70">
            <div class="card__icon">${icon('compass', 'icon icon--lg', 24)}</div>
            <h3>No engagement economy</h3>
            <p>Cove does not sell ads, rank stories to maximise time on page, or run a recommendation server. Discover uses a small on-device model with an explicit 18-hour freshness half-life and user feedback. The feed can be empty; it will not invent stories.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="140">
            <div class="card__icon">${icon('book', 'icon icon--lg', 24)}</div>
            <h3>Reading is a first-class surface</h3>
            <p>The reader extracts prose locally, strips scripts and navigation, and caches articles for offline reading. It does not bypass paywalls. When extraction fails, it says so and links to the source. Library adds full-text search, local tags, print, and clean HTML export.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="210">
            <div class="card__icon">${icon('timer', 'icon icon--lg', 24)}</div>
            <h3>Audio without audio files</h3>
            <p>The sound engine synthesises pads and textures with Web Audio: four modulation modes and six textures, including Deep Brown Noise. There are no sample packs, streaming licences, or audio downloads. The trade-off: it sounds synthetic by design, not like produced music.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="280">
            <div class="card__icon">${icon('shield', 'icon icon--lg', 24)}</div>
            <h3>Honest smallness</h3>
            <p>Split budgets cap the initial new-tab path at 140 KB gzipped, each lazy surface at 45 KB, the Everywhere entry at 45 KB, the background worker at 10 KB, and total runtime at 320 KB. The ${esc(RELEASE.version)} build measures 139.3 KB initial, 30.0 KB largest lazy surface, 41.6 KB Everywhere entry, 1.7 KB background, and 289.2 KB total runtime. The full archive is larger because wallpapers and fonts are bundled.</p>
          </article>
          <article class="card" data-reveal data-reveal-delay="350">
            <div class="card__icon">${icon('sparkles', 'icon icon--lg', 24)}</div>
            <h3>AI only if you ask</h3>
            <p>No AI provider, model, or key ships with Cove. Cove Mind is off by default. If you connect an OpenAI-compatible endpoint, three explicit tasks work on the article in front of you, source text is treated as untrusted data, and writes need confirmation. The key never reaches settings or backups.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="weaker-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Where Cove is weaker</p>
            <h2 class="section-title" id="weaker-title">The rows a <em>sales page hides.</em></h2>
            <p>Cove is a deliberately constrained local tool. These are real limits in ${esc(RELEASE.version)}, not temporary launch copy.</p>
          </div>
        </div>
        <div class="table-wrap" data-reveal>
          <table>
            <caption>Honest limits and the kind of product that fits better.</caption>
            <thead><tr><th scope="col">Area</th><th scope="col">Cove ${esc(RELEASE.version)}</th><th scope="col">Better fit if you need…</th></tr></thead>
            <tbody>
              ${weakerRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="fit-title">
      <div class="container">
        <div class="two-col">
          <div class="card">
            <div class="card__icon">${icon('check', 'icon icon--lg', 24)}</div>
            <h2 class="h3" id="fit-title">Cove is a good fit if you…</h2>
            <ul class="check-list">
              <li>${icon('check', 'icon icon--sm', 16)}<span>want a calm new tab with real utility, not a content portal,</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>prefer local data and no account,</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>read a handful of curated sources rather than a thousand feeds,</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>want a focus timer and soundscape in the same surface,</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>are comfortable loading an unpacked extension or building from source,</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span>value documented budgets, a public network ledger, and reproducible tests.</span></li>
            </ul>
          </div>
          <div class="card">
            <div class="card__icon">${icon('close', 'icon icon--lg', 24)}</div>
            <h2 class="h3">Cove is a poor fit if you…</h2>
            <ul class="check-list check-list--cross">
              <li>${icon('close', 'icon icon--sm', 16)}<span>need automatic multi-device sync today,</span></li>
              <li>${icon('close', 'icon icon--sm', 16)}<span>depend on team feed workflows or per-source automation rules,</span></li>
              <li>${icon('close', 'icon icon--sm', 16)}<span>want a produced music or ambient library,</span></li>
              <li>${icon('close', 'icon icon--sm', 16)}<span>need formally audited accessibility certification,</span></li>
              <li>${icon('close', 'icon icon--sm', 16)}<span>require a managed enterprise deployment or a store listing today,</span></li>
              <li>${icon('close', 'icon icon--sm', 16)}<span>expect a bundled AI model or an assistant without setup.</span></li>
            </ul>
          </div>
        </div>
        <div class="callout mt-3">
          ${icon('heart', 'icon', 19)}
          <p><strong>Pricing honesty:</strong> Cove is free under Apache-2.0. There is no paid tier and no plan to add one in the current roadmap. If the project later accepts donations or sponsorships, that must not change the local-first data model or add tracking. Competitor prices are not listed because they change frequently and vary by region and plan. If you maintain an alternative and believe a row is inaccurate, <a href="${SITE.issues}" rel="noopener">open an issue</a> with a source.</p>
        </div>
      </div>
    </section>`;

  return {
    slug: 'compare',
    out: 'compare/index.html',
    depth: 1,
    title: 'Compare Cove — local-first new tab vs. dashboards, RSS readers & focus apps',
    description:
      'An honest category-level comparison of Cove 1.0 with default browser new tabs, wallpaper dashboards, cloud RSS readers, and focus apps — including where Cove is weaker.',
    ogTitle: 'Compare Cove — categories, not scorecards',
    body,
    jsonLd: [
      webPageLd({
        path: 'compare/',
        name: 'Compare Cove — local-first new tab vs. dashboards, RSS readers & focus apps',
        description:
          'Qualitative comparison of Cove 1.0 with adjacent product categories, with an explicit list of Cove’s limits.',
        type: 'WebPage'
      }),
      breadcrumbLd([
        { name: 'Home', path: '' },
        { name: 'Compare', path: 'compare/' }
      ])
    ]
  };
}
