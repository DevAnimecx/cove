import { SITE, RELEASE } from '../data/facts.mjs';
import { icon } from '../layout.mjs';

export function renderNotFound() {
  const base = '/cove/';
  const cards = [
    ['Install Cove', 'Two-minute manual install for Chrome, Brave, Arc, Edge, Firefox 140+, and Zen.', 'install/'],
    ['Documentation hub', 'Shortcuts, build commands, test numbers, Everywhere PWA, and every source document.', 'docs/'],
    ['Privacy & network ledger', 'Every destination, default, permission, and control in Cove 1.0.0.', 'privacy/'],
    ['FAQ', 'Direct answers about pricing, offline support, AI, and stores.', 'faq/']
  ]
    .map(
      ([title, text, href]) => `<a class="doc-card" href="${base}${href}">
          <strong>${title} ${icon('arrowRight', 'icon icon--sm', 15)}</strong>
          <span>${text}</span>
        </a>`
    )
    .join('\n        ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <div class="page-hero__inner page-hero__inner--single">
          <div>
            <p class="eyebrow">404 · Signal lost beyond the horizon</p>
            <h1>This horizon is <em>empty.</em></h1>
            <p class="lede">The page you asked for does not exist on the Cove website. It may have moved during the 1.0 launch, or the link may have a typo. Nothing is broken on your side — pick a route below.</p>
            <div class="hero__actions mt-3">
              <a class="btn btn--primary btn--lg" href="${base}">${icon('arrowRight', 'icon', 18)} Back to Cove</a>
              <a class="btn btn--ghost btn--lg" href="${base}install/">Install ${RELEASE.version}</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="routes-title">
      <div class="container">
        <h2 class="sr-only" id="routes-title">Popular destinations</h2>
        <div class="doc-grid">
        ${cards}
        </div>
        <p class="small muted mt-3">Looking for the repository? <a href="${SITE.repo}" rel="noopener">github.com/DevAnimecx/cove</a> · <a href="${SITE.releases}" rel="noopener">All releases</a> · <a href="${base}llms.txt">llms.txt</a></p>
      </div>
    </section>`;

  return {
    slug: 'not-found',
    out: '404.html',
    depth: 1,
    base,
    noindex: true,
    title: 'Page not found — Cove',
    description: 'The requested Cove website page could not be found. Return home, install Cove 1.0.0, or browse the docs, privacy ledger, and FAQ.',
    body
  };
}
