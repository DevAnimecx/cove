import { SITE, RELEASE, METRICS, VERIFICATION } from '../data/facts.mjs';
import { esc, icon } from '../layout.mjs';
import { breadcrumbLd, webPageLd } from '../seo.mjs';

const SHORTCUTS = [
  ['<kbd>1</kbd> – <kbd>5</kbd>', 'Switch stages', 'Bento Dashboard, Ambient Home, Focus Sanctuary, Pure 4K Stillness, Stillwater'],
  ['<code>/</code>', 'Focus search or open palette', 'Focuses search on Bento, Ambient, and Stillwater; opens the palette on other stages'],
  ['<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd>', 'Command palette', 'Tabs, sessions, notes, captures, stages, settings, Rooms, Worlds, and palette commands'],
  ['<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>,</kbd> or <code>,</code>', 'Settings Studio', 'Twelve searchable sections'],
  ['<code>C</code>', 'Quick Capture', 'Local task, note, or link capture; <kbd>Shift</kbd>+<kbd>Enter</kbd> adds a line'],
  ['<code>S</code>', 'Sidekick', 'Read-only local briefing; no network, no writes, no scores'],
  ['<code>R</code>', 'Cycle Rooms', 'When more than one local Room exists'],
  ['<code>M</code>', 'Sound Sanctuary', 'Procedural mixer with four modes and six textures'],
  ['<code>D</code>', 'Toggle Discover', 'Returns to the previous stage when closing'],
  ['<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>', 'Save window as session', 'Non-destructive; tabs stay open'],
  ['<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd>', 'Save page to Read Later', 'Opens a new tab with the palette prefilled'],
  ['<kbd>Esc</kbd>', 'Close topmost surface', 'Welcome tour first, then Sidekick, Focus Review, Library, Cove Mind, Quick Capture, and the rest']
];

const DOC_LINKS = [
  ['Features', 'https://github.com/DevAnimecx/cove/blob/main/docs/features.md', 'Every shipped surface, including honest limitations.'],
  ['Architecture', 'https://github.com/DevAnimecx/cove/blob/main/docs/architecture.md', 'Runtime layers, data flow, Everywhere companion, and failure modes.'],
  ['Privacy', 'https://github.com/DevAnimecx/cove/blob/main/docs/privacy.md', 'Endpoint-level network ledger, defaults, storage, and deletion.'],
  ['Security', 'https://github.com/DevAnimecx/cove/blob/main/SECURITY.md', 'Threat model, permissions, and coordinated disclosure.'],
  ['Data model', 'https://github.com/DevAnimecx/cove/blob/main/docs/data-model.md', 'Storage keys, settings schema v11, backup v8, and migrations.'],
  ['Performance', 'https://github.com/DevAnimecx/cove/blob/main/docs/performance.md', 'Split-budget method and measured results.'],
  ['Testing', 'https://github.com/DevAnimecx/cove/blob/main/docs/testing.md', 'Unit, integration, browser, accessibility, and visual gates.'],
  ['Accessibility', 'https://github.com/DevAnimecx/cove/blob/main/docs/accessibility.md', 'Keyboard, focus, contrast, motion, and what remains unverified.'],
  ['Discover', 'https://github.com/DevAnimecx/cove/blob/main/docs/discover.md', 'Sources, local ranking, extraction, and caching.'],
  ['Focus Sound', 'https://github.com/DevAnimecx/cove/blob/main/docs/neural-audio.md', 'Synthesis graph, modes, textures, and safety notes.'],
  ['Smart Engine', 'https://github.com/DevAnimecx/cove/blob/main/docs/smart-engine.md', 'Signals, Markov memory, decay, and opt-out controls.'],
  ['Design system', 'https://github.com/DevAnimecx/cove/blob/main/docs/design-system.md', 'Tokens, typography, atmosphere, and motion.'],
  ['Keyboard shortcuts', 'https://github.com/DevAnimecx/cove/blob/main/docs/keyboard-shortcuts.md', 'Full shortcut, palette, and pointer reference.'],
  ['Internationalization', 'https://github.com/DevAnimecx/cove/blob/main/docs/i18n.md', 'Five locales and how to add a language.'],
  ['Troubleshooting', 'https://github.com/DevAnimecx/cove/blob/main/docs/troubleshooting.md', 'Fixes for common install and runtime problems.'],
  ['Releasing', 'https://github.com/DevAnimecx/cove/blob/main/docs/releasing.md', 'Versioning, packaging, checksums, Pages deploy, and CI.'],
  ['Contributing', 'https://github.com/DevAnimecx/cove/blob/main/docs/contributing.md', 'Setup, conventions, and review expectations.'],
  ['Roadmap', 'https://github.com/DevAnimecx/cove/blob/main/docs/roadmap.md', 'Priorities and non-goals after 1.0.']
].map(
  ([title, href, desc]) => `<a class="doc-card" href="${href}" rel="noopener">
            <strong>${title} ${icon('arrowUpRight', 'icon icon--sm', 15)}</strong>
            <span>${desc}</span>
          </a>`
).join('\n          ');

export function renderDocs(ctx) {
  const rel = '../';
  const shortcutRows = SHORTCUTS.map(
    ([keys, action, notes]) => `<tr><th scope="row">${keys}</th><td>${action}</td><td>${notes}</td></tr>`
  ).join('\n              ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb">
          <ol class="breadcrumbs">
            <li><a href="${rel}">Home</a></li>
            <li aria-current="page">Docs</li>
          </ol>
        </nav>
        <div class="page-hero__inner">
          <div>
            <p class="eyebrow">Documentation hub · Cove ${esc(RELEASE.version)} “${esc(RELEASE.codename)}”</p>
            <h1>Everything you need to <em>understand Cove.</em></h1>
            <p class="lede">This hub is the fast path: install, shortcuts, build commands, verification numbers, data model, accessibility notes, and links to every source document. The repository docs remain the source of truth.</p>
          </div>
          <div class="page-hero__aside">
            <div class="callout">
              ${icon('book', 'icon', 19)}
              <p><strong>Jump to:</strong> <a href="#build">Build from source</a> · <a href="#verify">Verify</a> · <a href="#everywhere">Everywhere</a> · <a href="#privacy">Privacy</a> · <a href="#accessibility">Accessibility</a> · <a href="#documents">All documents</a></p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="overview-title">
      <div class="container">
        <div class="answer-box" data-reveal>
          <span class="answer-box__label">In one paragraph</span>
          <p><strong>Cove is a Manifest V3 browser new tab extension built with Svelte 5, TypeScript, and Vite 6.</strong> The new tab, workspace, RSS newsroom, offline reader, and focus tools run in an extension page backed by <code>chrome.storage.local</code> and IndexedDB. A separate offline PWA companion, Cove Everywhere, builds from the same source to <code>dist-everywhere/</code> and never enters the extension archive. There is no Cove server, account, analytics, or hosted AI proxy.</p>
        </div>
        <div class="metrics mt-3">
          <article class="metric"><div class="metric__value">${METRICS.initialPath.value}<small>KB</small></div><p class="metric__label">Initial new-tab path</p><p class="metric__note">limit ${METRICS.initialPath.limit}</p></article>
          <article class="metric"><div class="metric__value">${METRICS.largestLazy.value}<small>KB</small></div><p class="metric__label">Largest lazy surface</p><p class="metric__note">Settings Studio · limit ${METRICS.largestLazy.limit}</p></article>
          <article class="metric"><div class="metric__value">${METRICS.everywhereEntry.value}<small>KB</small></div><p class="metric__label">Everywhere entry</p><p class="metric__note">limit ${METRICS.everywhereEntry.limit}</p></article>
          <article class="metric"><div class="metric__value">${METRICS.background.value}<small>KB</small></div><p class="metric__label">Background worker</p><p class="metric__note">limit ${METRICS.background.limit}</p></article>
          <article class="metric"><div class="metric__value">${METRICS.totalRuntime.value}<small>KB</small></div><p class="metric__label">Total runtime</p><p class="metric__note">including Everywhere · limit ${METRICS.totalRuntime.limit}</p></article>
        </div>
        <p class="small muted mt-2">Gzipped JavaScript + CSS measured by <code>npm run budget</code> on the ${esc(RELEASE.version)} build. Runtime code only; fonts and wallpapers are bundled local assets.</p>
      </div>
    </section>

    <section class="section section--alt" id="shortcuts" aria-labelledby="shortcuts-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Keyboard first</p>
            <h2 class="section-title" id="shortcuts-title">Shortcuts worth <em>memorising.</em></h2>
            <p>Single-key shortcuts never fire inside editable fields. Destructive actions confirm or provide undo. Browser-level extension shortcuts can be rebound.</p>
          </div>
          <a class="btn btn--soft" href="https://github.com/DevAnimecx/cove/blob/main/docs/keyboard-shortcuts.md" rel="noopener">Full shortcut reference ${icon('arrowUpRight', 'icon icon--sm', 15)}</a>
        </div>
        <div class="table-wrap" data-reveal>
          <table>
            <caption>Common Cove shortcuts. On macOS, use Command where Ctrl is listed.</caption>
            <thead><tr><th scope="col">Shortcut</th><th scope="col">Action</th><th scope="col">Notes</th></tr></thead>
            <tbody>
              ${shortcutRows}
            </tbody>
          </table>
        </div>
        <div class="callout mt-3">
          ${icon('terminal', 'icon', 19)}
          <p><strong>Search syntax:</strong> bangs such as <code>!g</code>, <code>!ddg</code>, <code>!gh</code>, <code>!w</code>, and <code>!mdn</code>; instant arithmetic and conversions; palette commands such as <code>todo:</code>, <code>link:</code>, <code>note:</code>, <code>weather:</code>, <code>new session:</code>, and <code>read later:</code>.</p>
        </div>
      </div>
    </section>

    <section class="section" id="build" aria-labelledby="build-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Build from source</p>
            <h2 class="section-title" id="build-title">One toolchain, <em>three outputs.</em></h2>
            <p>Requires Node.js 22.18 or newer. <code>npm ci</code> installs locked dependencies into <code>node_modules/</code>; there is no native build step and no global CLI to install. The extension, the Everywhere companion, and this website all build locally from the same repository.</p>
          </div>
        </div>
        <div class="two-col">
          <div class="cmd">
            <div class="cmd__bar">
              <span>${icon('terminal', 'icon icon--sm', 14)} Clone, install, build</span>
              <button class="copy-btn" type="button" data-copy-target="#docs-build-cmd" data-copy-label><span data-copy-label>Copy</span></button>
            </div>
            <pre><code id="docs-build-cmd">git clone https://github.com/DevAnimecx/cove.git
cd cove
npm ci
npm run typecheck
npm test
npm run build
npm run build:site</code></pre>
          </div>
          <div class="card">
            <h3>What each command produces</h3>
            <ul class="check-list">
              <li>${icon('check', 'icon icon--sm', 16)}<span><code>npm run dev</code> — Vite dev server for the extension page on port 5173, with offline fixtures for the newsroom.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><code>npm run build</code> — builds <code>dist/</code> and <code>dist-everywhere/</code>, then packages <code>unpacked-chrome-mv3/</code>, <code>releases/</code>, and <code>public/downloads/</code> with SHA-256 checksums and <code>release-manifest.json</code>.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><code>npm run build:site</code> — generates the static website into <code>site-dist/</code>. <code>npm run preview:site</code> serves it at <code>http://localhost:4175</code>.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><code>npm run preview</code> — Vite preview for <code>dist/</code>; <code>npm run preview:everywhere</code> previews the PWA on port 4174.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><code>npm run sync:version</code> — keeps package, manifests, and lockfile versions aligned.</span></li>
            </ul>
          </div>
        </div>
        <div class="callout mt-3">
          ${icon('shield', 'icon', 19)}
          <p><strong>Everywhere stays separate.</strong> <code>npm run build</code> runs the extension build and the Everywhere build as separate Vite configs. The extension archive is built from <code>dist/</code> only; Everywhere output in <code>dist-everywhere/</code> is never copied into it.</p>
        </div>
      </div>
    </section>

    <section class="section section--alt" id="verify" aria-labelledby="verify-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Reproducible verification</p>
            <h2 class="section-title" id="verify-title">Test counts, <em>not testimonials.</em></h2>
            <p>All browser tests run against offline fixtures with an external-host guard and a fixed clock. Automated accessibility scans use axe; they are checks, not a formal WCAG audit.</p>
          </div>
        </div>
        <div class="release-grid">
          <article class="release-block">
            <h3>${icon('check', 'icon', 18)} Logic &amp; integration</h3>
            <ul>
              <li><strong>${VERIFICATION.unitTests} unit tests</strong> across ${VERIFICATION.unitFiles} files (<code>npm test</code>).</li>
              <li><strong>${VERIFICATION.coreAudits} core integration audits</strong> (<code>npm run test:core</code>): MV3 packaging and CSP, product integrity and lazy registry, Everywhere separation.</li>
              <li><strong>Split budget check</strong> (<code>npm run budget</code>) over the built extension and Everywhere output.</li>
              <li><strong>Site tests</strong> (<code>npm run test:site</code>): links, required pages, downloads, structured data, no remote assets, launch-effect hooks, and static-output checks.</li>
            </ul>
          </article>
          <article class="release-block">
            <h3>${icon('check', 'icon', 18)} Browser &amp; release</h3>
            <ul>
              <li><strong>${VERIFICATION.e2eTests} Playwright E2E and axe tests</strong> (<code>npm run test:e2e</code>): smoke, Horizon M1–M6, Everywhere, and accessibility scans.</li>
              <li><strong>${VERIFICATION.visualBaselines} visual baselines</strong> (<code>npm run test:visual</code>); ${VERIFICATION.playwrightTotal} Playwright tests in total.</li>
              <li><strong>Release verification</strong> (<code>npm run verify</code>): manifest, CSP, archive contents, Everywhere separation, checksums, and homepage expectations.</li>
              <li><strong>GitHub Actions</strong>: CI on pushes and pull requests; tag-triggered release workflow publishes verified assets and checksums.</li>
            </ul>
          </article>
        </div>
        <p class="small muted mt-3">The exact per-file coverage lives in <a href="https://github.com/DevAnimecx/cove/blob/main/docs/testing.md" rel="noopener">docs/testing.md</a>. Counts are updated with the release; including this site’s suite, the full test command set is larger than the extension counts above.</p>
      </div>
    </section>

    <section class="section" id="everywhere" aria-labelledby="everywhere-title">
      <div class="container">
        <div class="two-col">
          <div>
            <p class="eyebrow">Cove Everywhere</p>
            <h2 class="section-title" id="everywhere-title">An offline companion, <em>not a sync service.</em></h2>
            <p class="lede">Cove Everywhere is a separate installable PWA built from the same repository. It covers Read Later, Notes, Quick Capture, and Continuity import/export using the shared <code>CoveFullExport</code> JSON format.</p>
            <ul class="check-list mt-3">
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Zero network calls.</strong> Its generated service worker precaches the app shell; fonts and icons are bundled.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>No extension APIs.</strong> It runs as an ordinary PWA on its own origin.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>No account, no sync service, no mobile new-tab override.</strong> Move data with explicit JSON export/import.</span></li>
              <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Never in the extension archive.</strong> It builds to <code>dist-everywhere/</code> and is not hosted on this site.</span></li>
            </ul>
          </div>
          <div class="cmd">
            <div class="cmd__bar">
              <span>${icon('terminal', 'icon icon--sm', 14)} Build &amp; preview Everywhere locally</span>
              <button class="copy-btn" type="button" data-copy-target="#docs-everywhere-cmd" data-copy-label><span data-copy-label>Copy</span></button>
            </div>
            <pre><code id="docs-everywhere-cmd">npm run build:everywhere
npm run preview:everywhere
# open http://localhost:4174
# entry ${METRICS.everywhereEntry.value} KB · sw.js ${METRICS.serviceWorker.value} KB</code></pre>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--alt" id="privacy" aria-labelledby="privacy-docs-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Privacy &amp; data</p>
            <h2 class="section-title" id="privacy-docs-title">The short version, <em>with links to the long one.</em></h2>
            <p>The full endpoint-level ledger, local storage map, permissions, and Cove Mind request details are on the <a href="${rel}privacy/">privacy page</a>.</p>
          </div>
          <a class="btn btn--ghost" href="${rel}privacy/">Open privacy ledger ${icon('arrowRight', 'icon icon--arrow', 16)}</a>
        </div>
        <div class="three-col">
          <article class="card">
            <div class="card__icon">${icon('lock', 'icon icon--lg', 24)}</div>
            <h3>Local by default</h3>
            <p>Settings (schema v${RELEASE.settingsSchema}), Rooms, Worlds, notes, sessions, captures, and reading data live in your browser profile. No account, no Cove server, no sync service. JSON backups use schema v${RELEASE.backupSchema} and migrate older files forward.</p>
          </article>
          <article class="card">
            <div class="card__icon">${icon('globe', 'icon icon--lg', 24)}</div>
            <h3>Network features are listed</h3>
            <p>Discover (11 curated feeds + 3 keyless APIs), RSS, weather, live search suggestions, favicons, read-later metadata, optional Unsplash, the installed-extension GitHub release check, and optional Cove Mind. Each is documented with its destination, default, and control.</p>
          </article>
          <article class="card">
            <div class="card__icon">${icon('sparkles', 'icon icon--lg', 24)}</div>
            <h3>Cove Mind is opt-in</h3>
            <p>Off by default, no provider or key shipped, HTTPS or loopback endpoint only, source capped at 12,000 characters and wrapped as untrusted data, notes only after confirmation, API key only in session storage. See <a href="${SITE.privacyPolicy}#network-ledger" rel="noopener">docs/privacy.md</a>.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="accessibility" aria-labelledby="a11y-title">
      <div class="container">
        <div class="two-col">
          <div>
            <p class="eyebrow">Accessibility, stated honestly</p>
            <h2 class="section-title" id="a11y-title">Built for keyboards. <em>Checked by axe. Not certified.</em></h2>
            <p class="lede">Cove implements keyboard shortcuts, visible focus rings, focus traps with restore in dialogs, labelled controls, local fonts, and reduced-motion fallbacks. Playwright runs axe scans across empty and populated surfaces. That is automated coverage, not a formal WCAG conformance audit.</p>
            <p class="mt-2"><a href="https://github.com/DevAnimecx/cove/blob/main/docs/accessibility.md" rel="noopener">Read the accessibility notes ${icon('arrowUpRight', 'icon icon--sm', 15)}</a></p>
          </div>
          <ul class="check-list">
            <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Keyboard:</strong> stages, palette, Settings, Quick Capture, Sidekick, Sound Sanctuary, Discover, Rooms, and extension commands have shortcuts.</span></li>
            <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Focus:</strong> Welcome tour, Quick Capture, Sidekick, Focus Review, Library, Cove Mind, Tab Sessions, and Studio Gallery trap Tab focus, close with <kbd>Esc</kbd>, and restore the opener where implemented.</span></li>
            <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Semantics:</strong> native buttons and labelled groups; the side dock Tools button is a disclosure with <code>aria-expanded</code> and <code>aria-controls</code>.</span></li>
            <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Motion:</strong> <code>prefers-reduced-motion</code> disables non-essential transitions; on this website it stops the canvas horizon loop and scroll reveals.</span></li>
            <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Contrast &amp; type:</strong> configurable UI scale, bundled fonts, AA-targeted palette; muted text is reserved for metadata.</span></li>
            <li>${icon('check', 'icon icon--sm', 16)}<span><strong>Audio:</strong> starts only after a gesture, is adjustable, and stops from the mixer or focus stage.</span></li>
            <li>${icon('close', 'icon icon--sm', 16)}<span><strong>Not claimed:</strong> formal WCAG certification, screen-reader testing on every platform, or full localization of every string.</span></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section section--alt" id="documents" aria-labelledby="documents-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Source documents</p>
            <h2 class="section-title" id="documents-title">The full <em>library.</em></h2>
            <p>Every document opens on GitHub from the tagged release’s branch so the source of truth stays versioned with the code.</p>
          </div>
          <a class="btn btn--ghost" href="${SITE.docs}" rel="noopener">docs/README.md ${icon('arrowUpRight', 'icon icon--sm', 15)}</a>
        </div>
        <div class="doc-grid">
          ${DOC_LINKS}
        </div>
        <div class="callout mt-3">
          ${icon('code', 'icon', 19)}
          <p><strong>For AI assistants and crawlers:</strong> <a href="${rel}llms.txt">llms.txt</a> and <a href="${rel}llms-full.txt">llms-full.txt</a> carry the canonical facts, <a href="${rel}facts.json">facts.json</a> is machine-readable, and <a href="${rel}structured-data.json">structured-data.json</a> mirrors the JSON-LD graph. Structured content is licensed under Apache-2.0 with the project.</p>
        </div>
      </div>
    </section>`;

  return {
    slug: 'docs',
    out: 'docs/index.html',
    depth: 1,
    title: 'Documentation Hub — Cove',
    description:
      'Cove docs hub: keyboard shortcuts, build commands, split-budget numbers, test counts, Everywhere PWA, privacy summary, accessibility notes, and links to every source document.',
    ogTitle: 'Cove documentation hub — build, verify, and understand Cove',
    body,
    jsonLd: [
      webPageLd({
        path: 'docs/',
        name: 'Documentation Hub — Cove',
        description:
          'Fast-path documentation for Cove 1.0.0: shortcuts, builds, tests, privacy, Everywhere, accessibility, and source documents.',
        type: 'TechArticle'
      }),
      breadcrumbLd([
        { name: 'Home', path: '' },
        { name: 'Docs', path: 'docs/' }
      ])
    ]
  };
}
