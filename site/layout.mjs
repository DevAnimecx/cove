import { SITE, RELEASE, METRICS, VERIFICATION } from './data/facts.mjs';

export function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** JSON-LD must never be able to close its script tag. */
export function jsonLdScript(data) {
  const json = JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

const ICONS = {
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/>',
  github:
    '<path d="M9 19c-4 1.5-4-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V23"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.7 7.5 9 4.3-1.3 7.5-4.5 7.5-9V6L12 3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15ZM5 16l.6 1.5L7 18l-1.4.5L5 20l-.6-1.5L3 18l1.4-.5L5 16Z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/>',
  inbox: '<path d="M4 13h4l1.5 3h5L16 13h4"/><path d="M5.5 5h13L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6L5.5 5Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 17l9 5 9-5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.6 4.2 5.6 4.2 9s-1.4 6.4-4.2 9c-2.8-2.6-4.2-5.6-4.2-9S9.2 5.6 12 3Z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  terminal: '<path d="m5 7 5 5-5 5M12 17h7"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/><circle cx="15.5" cy="14.5" r="1"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.6 12 20 12 20Z"/>',
  star: '<path d="m12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.3 6.5 20.2l1.1-6.2L3 9.6l6.3-.9L12 3Z"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>'
};

export function icon(name, className = 'icon', size = 20) {
  const body = ICONS[name] || ICONS.sparkles;
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

const NAV_ITEMS = [
  { slug: 'install', label: 'Install' },
  { slug: 'privacy', label: 'Privacy' },
  { slug: 'docs', label: 'Docs' },
  { slug: 'compare', label: 'Compare' },
  { slug: 'changelog', label: 'Changelog' },
  { slug: 'faq', label: 'FAQ' }
];

export function relRoot(depth) {
  return depth > 0 ? '../'.repeat(depth) : './';
}

/** Build a depth-relative URL for a site path such as "install/" or "assets/site.css". */
export function hrefFor(depth, path = '') {
  const rel = relRoot(depth);
  if (!path) return rel;
  return `${rel}${path}`;
}

export function renderLayout(page, ctx = {}) {
  const depth = page.depth ?? 0;
  // 404.html can be served for arbitrarily nested missing URLs, so it opts into a root-absolute base.
  const rel = page.base || relRoot(depth);
  const canonical = page.canonical || `${SITE.origin}/${page.out.replace(/index\.html$/, '')}`;
  const ogImage = `${SITE.origin}/assets/img/social-preview.png`;
  const nav = NAV_ITEMS.map((item) => {
    const active = page.slug === item.slug ? ' aria-current="page"' : '';
    return `<a class="nav-link${page.slug === item.slug ? ' is-active' : ''}" href="${rel}${item.slug}/"${active}>${item.label}</a>`;
  }).join('\n          ');

  const ldScripts = (page.jsonLd || [])
    .map((node) => jsonLdScript(node['@context'] ? node : { '@context': 'https://schema.org', ...node }))
    .join('\n    ');
  const noindex = page.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">';

  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="dark light">
    <title>${esc(page.title)}</title>
    <meta name="description" content="${esc(page.description)}">
    <meta name="author" content="${esc(SITE.author)}">
    ${noindex}
    ${page.noindex ? '' : `<link rel="canonical" href="${esc(canonical)}">`}
    <link rel="icon" href="${rel}assets/icons/cove.svg" type="image/svg+xml">
    <link rel="icon" href="${rel}assets/icons/icon32.png" sizes="32x32" type="image/png">
    <link rel="apple-touch-icon" href="${rel}assets/icons/icon128.png">
    <meta name="theme-color" content="#050914">
    <meta property="og:site_name" content="Cove">
    <meta property="og:type" content="${page.ogType || 'website'}">
    <meta property="og:title" content="${esc(page.ogTitle || page.title)}">
    <meta property="og:description" content="${esc(page.description)}">
    ${page.noindex ? '' : `<meta property="og:url" content="${esc(canonical)}">`}
    <meta property="og:image" content="${ogImage}">
    <meta property="og:image:width" content="1280">
    <meta property="og:image:height" content="640">
    <meta property="og:image:alt" content="Cove — Your calm corner of the web. Local-first, open source, no account.">
    <meta property="og:locale" content="en_US">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(page.ogTitle || page.title)}">
    <meta name="twitter:description" content="${esc(page.description)}">
    <meta name="twitter:image" content="${ogImage}">
    <script src="${rel}assets/js/theme.js"></script>
    <link rel="preload" href="${rel}assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="${rel}assets/fonts/instrument-serif.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${rel}assets/site.css">
    <link rel="alternate" type="application/atom+xml" title="Cove release notes" href="${rel}feed.xml">
    <link rel="alternate" type="text/plain" title="Cove LLM summary" href="${rel}llms.txt">
    ${ldScripts}
  </head>
  <body class="page-${esc(page.slug || 'page')}${page.bodyClass ? ` ${page.bodyClass}` : ''}">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <div class="scroll-progress" aria-hidden="true"><span data-scroll-progress></span></div>
    <div class="announce" role="region" aria-label="Release announcement">
      <div class="container announce__inner">
        <span class="announce__badge">New</span>
        <span class="announce__text">Cove ${esc(RELEASE.version)} “${esc(RELEASE.codename)}” — ${esc(RELEASE.edition)} is here.</span>
        <a class="announce__link" href="${rel}changelog/">See what’s new ${icon('arrowRight', 'icon icon--xs', 14)}</a>
      </div>
    </div>
    <header class="site-header" data-header>
      <div class="container header__inner">
        <a class="brand" href="${rel}" aria-label="Cove — home">
          <img src="${rel}assets/icons/cove.svg" width="36" height="36" alt="">
          <span class="brand__text">Cove <span class="brand__year">2027</span></span>
        </a>
        <nav class="site-nav" id="site-nav" aria-label="Primary">
          ${nav}
        </nav>
        <div class="header__actions">
          <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-label="Switch to light theme" title="Switch to light theme">
            ${icon('moon', 'icon icon--sun', 18)}${icon('sun', 'icon icon--moon', 18)}
          </button>
          <a class="btn btn--ghost btn--sm header__github" href="${SITE.repo}" rel="noopener">
            ${icon('github', 'icon', 16)}<span>GitHub</span>
          </a>
          <a class="btn btn--primary btn--sm header__cta" href="${rel}install/">Install free</a>
          <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav" aria-label="Open navigation menu">
            ${icon('menu', 'icon icon--menu', 20)}${icon('close', 'icon icon--close', 20)}
          </button>
        </div>
      </div>
    </header>
    <main id="main-content" tabindex="-1">
      ${page.body}
    </main>
    <footer class="site-footer">
      <div class="container">
        <div class="footer__top">
          <div class="footer__brand">
            <a class="brand" href="${rel}" aria-label="Cove — home">
              <img src="${rel}assets/icons/cove.svg" width="40" height="40" alt="">
              <span class="brand__text">Cove <span class="brand__year">2027</span></span>
            </a>
            <p class="footer__tagline">Your calm corner of the web. Local-first, open source, and built to leave you alone.</p>
            <p class="footer__badges"><span class="pill pill--quiet">Apache-2.0</span><span class="pill pill--quiet">No account</span><span class="pill pill--quiet">No analytics</span></p>
          </div>
          <div class="footer__cols">
            <div class="footer__col">
              <p class="footer__title">Product</p>
              <a href="${rel}install/">Install Cove</a>
              <a href="${rel}#features">Features</a>
              <a href="${rel}compare/">Compare</a>
              <a href="${rel}changelog/">Changelog</a>
              <a href="${rel}faq/">FAQ</a>
            </div>
            <div class="footer__col">
              <p class="footer__title">Trust</p>
              <a href="${rel}privacy/">Privacy &amp; network ledger</a>
              <a href="${rel}docs/#privacy">Privacy docs</a>
              <a href="${SITE.securityPolicy}" rel="noopener">Security policy</a>
              <a href="${SITE.securityAdvisories}" rel="noopener">Report a vulnerability</a>
              <a href="${SITE.repo}/blob/main/LICENSE" rel="noopener">Apache-2.0 license</a>
            </div>
            <div class="footer__col">
              <p class="footer__title">Build</p>
              <a href="${rel}docs/">Documentation hub</a>
              <a href="${SITE.repo}" rel="noopener">GitHub repository</a>
              <a href="${SITE.releases}" rel="noopener">All releases</a>
              <a href="${rel}llms.txt">llms.txt</a>
              <a href="${rel}feed.xml">Release feed</a>
            </div>
          </div>
        </div>
        <div class="footer__meta">
          <p>© ${RELEASE.copyright} DevAnimecx &amp; Cove Contributors · Apache-2.0 · Cove ${esc(RELEASE.version)} “${esc(RELEASE.codename)}” · ${esc(RELEASE.edition)}</p>
          <p>Not on the Chrome Web Store or Firefox Add-ons yet — manual install only. This site sets no cookies and runs no analytics.</p>
        </div>
      </div>
    </footer>
    <button class="to-top" type="button" data-to-top aria-label="Back to top" title="Back to top">${icon('arrowDown', 'icon', 18)}</button>
    <script src="${rel}assets/js/site.js" defer></script>
  </body>
</html>
`;
}

export { SITE, RELEASE, METRICS, VERIFICATION };
