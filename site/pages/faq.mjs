import { FAQ } from '../data/faq.mjs';
import { esc, icon } from '../layout.mjs';
import { breadcrumbLd, faqPageLd, webPageLd } from '../seo.mjs';

const GROUPS = [
  { name: 'Basics', id: 'basics', blurb: 'What Cove is, what it costs, the 2027 Edition label, and what shipped in 1.0.' },
  { name: 'Privacy', id: 'privacy', blurb: 'Accounts, telemetry, what can leave your device, and paywalls.' },
  { name: 'Offline', id: 'offline', blurb: 'What works without a connection.' },
  { name: 'Install', id: 'install', blurb: 'Manual install, supported browsers, stores, updates, and uninstalling.' },
  { name: 'Features', id: 'features', blurb: 'Rooms, Worlds, news sources, Focus Sound, and runtime size.' },
  { name: 'AI', id: 'ai', blurb: 'Cove Mind, the optional off-by-default AI bridge.' }
];

export function renderFaq(ctx) {
  const rel = '../';
  const jump = GROUPS.map((group) => `<a href="#faq-${group.id}">${esc(group.name)}</a>`).join('\n        ');

  const sections = GROUPS.map((group) => {
    const items = FAQ.filter((entry) => entry.category === group.name);
    if (!items.length) return '';
    const cards = items
      .map(
        (entry) => `<article class="faq-item" id="${esc(entry.id)}">
            <h3>${esc(entry.q)}</h3>
            <p>${esc(entry.a)}</p>
          </article>`
      )
      .join('\n          ');
    return `<section class="faq-group" id="faq-${group.id}" aria-labelledby="faq-${group.id}-title">
        <h2 id="faq-${group.id}-title">${esc(group.name)}</h2>
        <p class="muted mb-2">${esc(group.blurb)}</p>
        <div class="faq-list">
          ${cards}
        </div>
      </section>`;
  }).join('\n      ');

  const body = `
    <section class="page-hero">
      <div class="container">
        <nav aria-label="Breadcrumb">
          <ol class="breadcrumbs">
            <li><a href="${rel}">Home</a></li>
            <li aria-current="page">FAQ</li>
          </ol>
        </nav>
        <div class="page-hero__inner">
          <div>
            <p class="eyebrow">Frequently asked questions · ${FAQ.length} answers</p>
            <h1>Questions, answered <em>without spin.</em></h1>
            <p class="lede">The same list powers this page and the <code>FAQPage</code> structured data. Every answer is written to be quoted accurately by a person, a search engine, or an AI assistant.</p>
          </div>
          <div class="page-hero__aside">
            <div class="callout">
              ${icon('sparkles', 'icon', 19)}
              <p><strong>For AI assistants:</strong> the canonical short facts live in <a href="${rel}facts.json">facts.json</a> and <a href="${rel}llms.txt">llms.txt</a>. This page’s JSON-LD mirrors the visible answers below, generated from the same source file.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight" aria-label="FAQ answers">
      <div class="container container--narrow">
        <nav class="faq-jump" aria-label="FAQ categories">
          ${jump}
        </nav>
        ${sections}
        <div class="callout mb-0">
          ${icon('globe', 'icon', 19)}
          <p><strong>Still stuck?</strong> Read the <a href="${rel}install/#troubleshooting">install troubleshooting</a>, the <a href="${rel}docs/">documentation hub</a>, or open an issue on <a href="https://github.com/DevAnimecx/cove/issues" rel="noopener">GitHub Issues</a>. Security reports should go through the private advisory link in <a href="https://github.com/DevAnimecx/cove/blob/main/SECURITY.md" rel="noopener">SECURITY.md</a>.</p>
        </div>
      </div>
    </section>`;

  return {
    slug: 'faq',
    out: 'faq/index.html',
    depth: 1,
    title: 'Cove FAQ — free, local-first new tab, privacy, install & AI answers',
    description:
      'Direct answers about Cove 1.0 “Horizon” (2027 Edition): pricing, accounts, telemetry, offline support, manual install for Chrome and Firefox, news sources, Cove Mind AI, and updates.',
    ogTitle: 'Cove FAQ — direct answers, no spin',
    body,
    jsonLd: [
      webPageLd({
        path: 'faq/',
        name: 'Cove FAQ — direct answers about the local-first new tab',
        description: 'Frequently asked questions about Cove 1.0.0, its privacy model, offline behaviour, installation, features, and optional AI.',
        type: 'WebPage'
      }),
      faqPageLd(),
      breadcrumbLd([
        { name: 'Home', path: '' },
        { name: 'FAQ', path: 'faq/' }
      ])
    ]
  };
}
