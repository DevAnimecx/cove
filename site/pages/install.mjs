import { SITE, RELEASE } from '../data/facts.mjs';
import { icon, esc } from '../layout.mjs';
import { breadcrumbLd, webPageLd, installHowToLd } from '../seo.mjs';

function initialCommand(origin, file) {
  return `$d = "$HOME\\Cove-Extension"; New-Item -ItemType Directory -Force $d | Out-Null; Invoke-WebRequest "${origin}/downloads/${file}" -OutFile "$d\\cove.zip"; Expand-Archive -Force "$d\\cove.zip" $d; Start-Process explorer $d`;
}

const STATIC_STEPS = [
  {
    title: 'Download and unzip',
    html: 'Run the one-line command on the right, or press <strong>Download</strong>. It saves the archive and unpacks Cove into <code>%USERPROFILE%\\Cove-Extension</code>. Keep that folder where it is.'
  },
  {
    title: 'Open chrome://extensions',
    html: 'Paste <code>chrome://extensions</code> into your address bar and press Enter. Browsers block websites from opening their internal pages for you. <button class="copy-btn" type="button" data-copy="chrome://extensions">Copy URL</button>'
  },
  {
    title: 'Turn on Developer mode',
    html: 'Switch on <strong>Developer mode</strong> (top-right in Chrome, Edge, and Brave; visible on the extensions page in Arc). Keep it on — unpacked extensions need it to stay loaded.'
  },
  {
    title: 'Load the unpacked folder',
    html: 'Click <strong>Load unpacked</strong> and choose the <code>Cove-Extension</code> folder that contains <code>manifest.json</code>. If the button is greyed out, Developer mode is still off.'
  },
  {
    title: 'Open a new tab',
    html: 'Cove becomes your new tab right away. The <strong>Welcome to Cove</strong> tour explains the five network defaults and lets you switch each one off. Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> for the command palette.'
  }
];

const TROUBLESHOOTING = [
  {
    q: '“Load unpacked” is greyed out',
    a: 'Developer mode is still off. Flip the Developer mode switch on the extensions page and the button becomes active. In managed browser profiles, an administrator policy may block unpacked extensions entirely.'
  },
  {
    q: '“Manifest file is missing or unreadable”',
    a: 'You selected the folder that contains the unzipped files instead of the folder that contains manifest.json directly, or the archive was not fully extracted. Point Load unpacked at Cove-Extension itself; its top level should contain manifest.json, background.js, and index.html.'
  },
  {
    q: 'My Chromium browser disabled “Cove” on restart',
    a: 'Unpacked extensions load from the folder you chose. If you delete or move Cove-Extension after loading it, or unzip it into a temporary folder that gets cleaned, the browser cannot find it. Unzip once into a permanent home folder and load that folder. A store release will remove this step when it ships.'
  },
  {
    q: 'Firefox forgot Cove after I restarted',
    a: 'That is how Load Temporary Add-on works: it lasts until the browser closes. For a persistent unsigned install, use Firefox Developer Edition or Nightly with xpinstall.signatures.required set to false, then install the Firefox ZIP from about:addons → gear → Install Add-on From File. Cove is not signed on addons.mozilla.org yet.'
  },
  {
    q: 'Firefox refuses to install the ZIP',
    a: 'Release Firefox only installs add-ons signed by Mozilla. Use the temporary about:debugging route, or Developer Edition/Nightly with signature enforcement disabled. Never disable signature checks in a browser profile you rely on for sensitive browsing.'
  },
  {
    q: 'A new tab still opens my old page',
    a: 'Confirm Cove is enabled in the extensions page and that no other extension is overriding the new tab. After loading a new build, press Reload on the Cove card, then open a fresh tab.'
  },
  {
    q: 'Where is the source code?',
    a: 'The full source is in the GitHub repository and in cove-github-source-v1.0.0.zip. Build it with npm ci && npm run build; the Chrome and Firefox archives come from the same source.'
  }
];

export function renderInstall(ctx) {
  const { artifacts, rel = '../' } = ctx;
  const chrome = artifacts.chrome;
  const firefox = artifacts.firefox;
  const source = artifacts.source;
  const cmd = initialCommand(SITE.origin, chrome.filename);
  const staticSteps = STATIC_STEPS.map((step, index) => {
    const id = `step-chrome-${index + 1}`;
    return `<li class="step">
              <label for="${id}">
                <input type="checkbox" id="${id}" data-step-check="${id}">
                <span class="step__body">
                  <span class="step__title">${step.title}</span>
                  <span class="step__text">${step.html}</span>
                </span>
              </label>
            </li>`;
  }).join('\n            ');

  const installData = {
    origin: SITE.origin,
    version: RELEASE.version,
    artifacts: {
      chromium: {
        filename: chrome.filename,
        sizeLabel: chrome.sizeLabel || null,
        sha256: chrome.sha256 || null
      },
      firefox: {
        filename: firefox.filename,
        sizeLabel: firefox.sizeLabel || null,
        sha256: firefox.sha256 || null
      }
    }
  };

  const shaCell = (artifact) =>
    artifact.sha256
      ? `<code class="sha">${esc(artifact.sha256)}</code>`
      : '<span class="muted">Generated at packaging — see SHA256SUMS.txt</span>';

  const troubleshooting = TROUBLESHOOTING.map(
    (item) => `<details class="faq-item">
          <summary><strong>${esc(item.q)}</strong></summary>
          <p class="mt-1">${esc(item.a)}</p>
        </details>`
  ).join('\n        ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb">
          <ol class="breadcrumbs">
            <li><a href="${rel}">Home</a></li>
            <li aria-current="page">Install</li>
          </ol>
        </nav>
        <div class="page-hero__inner">
          <div>
            <p class="eyebrow">Easy install · Cove ${esc(RELEASE.version)} “${esc(RELEASE.codename)}”</p>
            <h1>Install Cove in <em>about two minutes.</em></h1>
            <p class="lede">No store account, no build tools, and no command line required. Pick your browser and operating system, follow the five steps, and keep the unzipped folder somewhere permanent.</p>
          </div>
          <div class="page-hero__aside">
            <div class="callout">
              ${icon('shield', 'icon', 19)}
              <p><strong>Before you start:</strong> Cove 1.0.0 is a manual-install release. It is not on the Chrome Web Store or Firefox Add-ons yet. Only download archives from this site or the official <a href="${SITE.releases}" rel="noopener">GitHub Releases</a>.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="wizard-title">
      <div class="container">
        <h2 class="sr-only" id="wizard-title">Interactive install wizard</h2>
        <div class="install-layout" data-install data-downloads="${rel}downloads/">
          <div class="wizard card">
            <div class="wizard__controls">
              <div class="segmented" role="group" aria-label="Choose your browser">
                <button type="button" data-browser-choice="chrome" aria-pressed="true">Chrome</button>
                <button type="button" data-browser-choice="brave" aria-pressed="false">Brave</button>
                <button type="button" data-browser-choice="arc" aria-pressed="false">Arc</button>
                <button type="button" data-browser-choice="edge" aria-pressed="false">Edge</button>
                <button type="button" data-browser-choice="firefox" aria-pressed="false">Firefox &amp; Zen</button>
              </div>
              <div class="segmented" role="group" aria-label="Choose your operating system">
                <button type="button" data-os-choice="windows" aria-pressed="true">Windows</button>
                <button type="button" data-os-choice="macos" aria-pressed="false">macOS</button>
                <button type="button" data-os-choice="linux" aria-pressed="false">Linux</button>
              </div>
            </div>
            <div class="wizard__progress">
              <progress class="meter" id="install-progress" value="0" max="5" aria-label="Install checklist progress">0 of 5 steps complete</progress>
              <span id="install-progress-text" aria-live="polite">0 of 5 steps complete</span>
              <button class="wizard__reset" type="button" data-install-reset>Reset</button>
            </div>
            <ol class="steps" id="install-steps">
            ${staticSteps}
            </ol>
            <p class="wizard__hint" id="install-note"><strong>Also works with</strong> Brave (<code>brave://extensions</code>), Arc (<code>arc://extensions</code>), and Edge (<code>edge://extensions</code>).</p>
            <p class="sr-only" id="install-live" aria-live="polite"></p>
          </div>

          <aside class="download-panel" aria-label="Download and verification commands">
            <div class="download-card">
              <div class="download-card__head">
                <span class="download-card__logo" id="install-logo" aria-hidden="true">C</span>
                <div>
                  <h2 id="install-browser-label">Chrome on Windows</h2>
                  <p>Version ${esc(RELEASE.version)} · released ${esc(RELEASE.dateLabel)} · Apache-2.0</p>
                </div>
              </div>
              <a class="btn btn--primary btn--block btn--lg" id="install-download-link" href="${rel}downloads/${esc(chrome.filename)}" download>
                ${icon('download', 'icon', 18)} Download ZIP
              </a>
              <div class="download-card__meta">
                <div class="meta--wide"><span>File</span><strong id="install-download-name">${esc(chrome.filename)}</strong></div>
                <div><span>Size</span><strong id="install-download-size">${esc(chrome.sizeLabel || 'See manifest')}</strong></div>
                <div><span>Version</span><strong>${esc(RELEASE.version)}</strong></div>
                <div class="meta--wide"><span>SHA-256</span><strong id="install-download-sha">${esc(chrome.sha256 || 'See SHA256SUMS.txt')}</strong></div>
              </div>
            </div>

            <div class="cmd">
              <div class="cmd__bar">
                <span>${icon('terminal', 'icon icon--sm', 14)} One-line download &amp; unzip</span>
                <button class="copy-btn" type="button" data-copy-target="#install-command" data-copy-label><span data-copy-label>Copy</span></button>
              </div>
              <pre><code id="install-command">${esc(cmd)}</code></pre>
            </div>

            <div class="cmd">
              <div class="cmd__bar">
                <span>${icon('shield', 'icon icon--sm', 14)} Verify the downloaded ZIP</span>
                <button class="copy-btn" type="button" data-copy-target="#install-verify" data-copy-label><span data-copy-label>Copy</span></button>
              </div>
              <pre><code id="install-verify">Get-FileHash "$HOME\\Cove-Extension\\cove.zip" -Algorithm SHA256</code></pre>
            </div>

            <p class="small muted">The command downloads from this site and unpacks into <code>Cove-Extension</code>. A website cannot flip your browser's Load unpacked switch for you — the last step always happens on your browser's extensions page. Prefer doing it by hand? Use the download button and unzip the archive yourself.</p>
            <div class="answer-band__links">
              <a class="pill" href="${rel}downloads/SHA256SUMS.txt">SHA256SUMS.txt</a>
              <a class="pill" href="${rel}downloads/release-manifest.json">release-manifest.json</a>
              <a class="pill" href="${SITE.latestRelease}" rel="noopener">GitHub Release</a>
            </div>
          </aside>
        </div>
        <script type="application/json" id="install-data">${JSON.stringify(installData).replace(/</g, '\\u003c')}</script>
      </div>
    </section>

    <section class="section section--alt" aria-labelledby="after-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">After install</p>
            <h2 class="section-title" id="after-title">What to do in your <em>first minute.</em></h2>
          </div>
        </div>
        <div class="three-col">
          <article class="card">
            <div class="card__icon">${icon('check', 'icon icon--lg', 24)}</div>
            <h3>Answer the Welcome tour</h3>
            <p>On a fresh profile, Cove opens with a short tour of its five network features — Discover &amp; RSS headlines, weather, read-later metadata, live search suggestions, and favicons. Each has a switch. The tour makes no network request itself and can be replayed any time from Settings or the command palette.</p>
          </article>
          <article class="card">
            <div class="card__icon">${icon('book', 'icon icon--lg', 24)}</div>
            <h3>Try three shortcuts</h3>
            <p><kbd>1</kbd>–<kbd>5</kbd> switch stages (try <kbd>5</kbd> for Stillwater), <kbd>C</kbd> opens Quick Capture, <kbd>S</kbd> opens the read-only Sidekick, and <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> opens the command palette. Press <kbd>,</kbd> for Settings Studio.</p>
          </article>
          <article class="card">
            <div class="card__icon">${icon('shield', 'icon icon--lg', 24)}</div>
            <h3>Export a backup early</h3>
            <p>Settings → Backup &amp; Updates exports a validated JSON file (backup schema v8) with your settings, Rooms, Worlds, notes, sessions, captures, and Read Later tags. The Cove Mind API key, if you ever add one, is never included. Uninstalling or resetting removes local data.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="verify" aria-labelledby="verify-title">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Checksums</p>
            <h2 class="section-title" id="verify-title">Verify before <em>you load.</em></h2>
            <p>Every archive is listed in <code>SHA256SUMS.txt</code> and <code>release-manifest.json</code>. Compare the digest after downloading; if it differs, delete the file and download again.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <caption>Cove ${esc(RELEASE.version)} release archives — sizes and SHA-256 digests from release-manifest.json</caption>
            <thead>
              <tr><th scope="col">Archive</th><th scope="col">File</th><th scope="col">Size</th><th scope="col">SHA-256</th></tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Chrome, Brave, Arc, Edge</th>
                <td><a href="${rel}downloads/${esc(chrome.filename)}" download>${esc(chrome.filename)}</a></td>
                <td>${esc(chrome.sizeLabel || '—')}</td>
                <td>${shaCell(chrome)}</td>
              </tr>
              <tr>
                <th scope="row">Firefox 140+ and Zen</th>
                <td><a href="${rel}downloads/${esc(firefox.filename)}" download>${esc(firefox.filename)}</a></td>
                <td>${esc(firefox.sizeLabel || '—')}</td>
                <td>${shaCell(firefox)}</td>
              </tr>
              <tr>
                <th scope="row">Source repository</th>
                <td><a href="${rel}downloads/${esc(source.filename)}" download>${esc(source.filename)}</a></td>
                <td>${esc(source.sizeLabel || '—')}</td>
                <td>${shaCell(source)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="small muted mt-2">The source archive excludes <code>node_modules</code>, build outputs, and release archives. The extension archives never include the Everywhere PWA or test files. Builds are reproducible from the tagged source; archive bytes can differ between zip tools, so always compare against the digest shipped with the release.</p>
      </div>
    </section>

    <section class="section section--alt" id="troubleshooting" aria-labelledby="trouble-title">
      <div class="container container--narrow">
        <div class="section-head">
          <div>
            <p class="eyebrow">Troubleshooting</p>
            <h2 class="section-title" id="trouble-title">If a step <em>gets stuck.</em></h2>
          </div>
        </div>
        <div class="faq-list">
          ${troubleshooting}
        </div>
        <div class="callout mt-3">
          ${icon('globe', 'icon', 19)}
          <p><strong>Cove Everywhere is separate.</strong> The offline PWA companion is built from the same repository with <code>npm run build:everywhere</code> and previewed with <code>npm run preview:everywhere</code>. It is not inside the extension ZIP and is not hosted on this site. See the <a href="${rel}docs/#everywhere">documentation hub</a> for what it includes.</p>
        </div>
      </div>
    </section>`;

  return {
    slug: 'install',
    out: 'install/index.html',
    depth: 1,
    title: 'Install Cove — Easy 2-minute manual install for Chrome & Firefox',
    description:
      'Install Cove 1.0.0 in about two minutes: pick your browser and OS, copy a one-line download command, load the unpacked extension, and verify the SHA-256 checksum.',
    ogTitle: 'Install Cove 1.0.0 — easy install wizard',
    body,
    jsonLd: [
      webPageLd({
        path: 'install/',
        name: 'Install Cove — Easy 2-minute manual install for Chrome & Firefox',
        description:
          'Interactive install guide for Cove 1.0.0 with browser-specific steps, one-line download commands, checksums, and troubleshooting.',
        type: 'WebPage'
      }),
      breadcrumbLd([
        { name: 'Home', path: '' },
        { name: 'Install', path: 'install/' }
      ]),
      installHowToLd()
    ]
  };
}
