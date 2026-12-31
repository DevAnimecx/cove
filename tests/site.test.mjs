import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix, resolve } from 'node:path';

import { buildSite, resolveArtifacts } from '../scripts/build-site.mjs';
import { expectedSeoFiles } from '../scripts/sync-seo.mjs';
import { SITE, RELEASE, METRICS, VERIFICATION, FACTS } from '../site/data/facts.mjs';
import { FAQ } from '../site/data/faq.mjs';
import { buildStructuredData } from '../site/seo.mjs';
import { buildFactsJson } from '../site/llms.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = mkdtempSync(join(tmpdir(), 'cove-site-test-'));
const result = buildSite({ outDir: OUT, requireDownloads: false });
const HTML_PAGES = result.pages.filter((page) => page.endsWith('.html'));
const readOut = (rel) => readFileSync(join(OUT, rel), 'utf8');
const readRoot = (rel) => readFileSync(join(ROOT, rel), 'utf8');

after(() => {
  rmSync(OUT, { recursive: true, force: true });
});

const EXTERNAL = /^(https?:|mailto:|tel:|data:)/i;
const DOWNLOAD_NAMES = [
  `downloads/${FACTS.releaseAssets.chrome}`,
  `downloads/${FACTS.releaseAssets.firefox}`,
  `downloads/${FACTS.releaseAssets.source}`
];

function tags(html, name) {
  const found = [];
  const re = new RegExp(`<${name}\\b[^>]*>`, 'gi');
  let match;
  while ((match = re.exec(html))) found.push(match[0]);
  return found;
}

function attrs(tag) {
  const map = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g;
  let match;
  while ((match = re.exec(tag))) {
    map[match[1].toLowerCase()] = match[2]
      .replaceAll('&amp;', '&')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'");
  }
  return map;
}

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1])
  );
}

function ldTypes(block) {
  if (Array.isArray(block['@graph'])) return block['@graph'].map((node) => node['@type']);
  return [block['@type']];
}

function allLdNodes(html) {
  return jsonLdBlocks(html).flatMap((block) => (Array.isArray(block['@graph']) ? block['@graph'] : [block]));
}

function titleOf(html) {
  return (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
}

function metaContent(html, attr, key) {
  const tag = tags(html, 'meta').find((item) => attrs(item)[attr] === key);
  return tag ? attrs(tag).content || '' : '';
}

function sha256File(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

test('site build produces every required page and local asset', () => {
  const expectedPages = [
    'index.html',
    'install/index.html',
    'privacy/index.html',
    'docs/index.html',
    'changelog/index.html',
    'compare/index.html',
    'faq/index.html',
    '404.html'
  ];
  assert.deepEqual([...HTML_PAGES].sort(), [...expectedPages].sort());
  assert.equal(result.version, RELEASE.version);
  for (const rel of [
    'assets/site.css',
    'assets/js/theme.js',
    'assets/js/site.js',
    'assets/img/social-preview.png',
    'assets/img/screenshots/newtab-dark.png',
    'assets/icons/cove.svg',
    'assets/fonts/inter.woff2',
    'assets/fonts/instrument-serif.woff2',
    'assets/fonts/instrument-serif-italic.woff2',
    'assets/fonts/plus-jakarta-sans.woff2',
    'assets/fonts/jetbrains-mono.woff2',
    '.nojekyll',
    'sitemap.xml',
    'robots.txt',
    'feed.xml',
    'llms.txt',
    'llms-full.txt',
    'facts.json',
    'structured-data.json',
    'humans.txt',
    '.well-known/security.txt'
  ]) {
    assert.ok(existsSync(join(OUT, rel)), `missing built asset ${rel}`);
  }
  assert.equal(FACTS.releaseAssets.chrome, `cove-chrome-mv3-v${RELEASE.version}.zip`);
});

test('every HTML page has a complete, page-specific head and metadata', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const page of HTML_PAGES) {
    const html = readOut(page);
    const is404 = page === '404.html';
    const title = titleOf(html);
    const description = metaContent(html, 'name', 'description');
    assert.ok(title.length >= 8, `${page}: title too short`);
    assert.ok(!titles.has(title), `${page}: duplicate title ${title}`);
    titles.add(title);
    assert.ok(description.length >= 70 && description.length <= 230, `${page}: description length ${description.length}`);
    assert.ok(!descriptions.has(description), `${page}: duplicate description`);
    descriptions.add(description);
    assert.ok(html.startsWith('<!doctype html>'), `${page}: doctype`);
    assert.match(html, /<html lang="en" data-theme="dark">/);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /<meta name="color-scheme" content="dark light">/);
    assert.equal(metaContent(html, 'name', 'author'), 'DevAnimecx');
    assert.ok(metaContent(html, 'property', 'og:title').length > 0);
    assert.ok(metaContent(html, 'property', 'og:description').length > 0);
    assert.equal(metaContent(html, 'property', 'og:image'), `${SITE.origin}/assets/img/social-preview.png`);
    assert.equal(metaContent(html, 'name', 'twitter:card'), 'summary_large_image');
    assert.ok(metaContent(html, 'name', 'twitter:image').startsWith(SITE.origin));

    const canonicalTag = tags(html, 'link').find((tag) => attrs(tag).rel === 'canonical');
    const robots = metaContent(html, 'name', 'robots');
    if (is404) {
      assert.equal(canonicalTag, undefined, '404 must not declare a canonical URL');
      assert.match(robots, /noindex/);
      assert.ok(!metaContent(html, 'property', 'og:url'), '404 should omit og:url');
    } else {
      assert.ok(canonicalTag, `${page}: missing canonical`);
      const expectedCanonical = `${SITE.origin}/${page.replace(/index\.html$/, '')}`;
      assert.equal(attrs(canonicalTag).href, expectedCanonical, `${page}: canonical`);
      assert.match(robots, /index, follow/);
      assert.equal(metaContent(html, 'property', 'og:url'), expectedCanonical);
    }
    assert.equal(metaContent(html, 'property', 'og:image:width'), '1280');
    assert.equal(metaContent(html, 'property', 'og:image:height'), '640');
  }
  assert.ok(!titles.has(''));
});

test('HTML structure, accessibility basics, and unique ids', () => {
  for (const page of HTML_PAGES) {
    const html = readOut(page);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${page}: exactly one h1`);
    assert.match(html, /<main id="main-content" tabindex="-1">/);
    assert.match(html, /<a class="skip-link" href="#main-content">Skip to content<\/a>/);
    assert.match(html, /<nav class="site-nav"[^>]*aria-label="Primary">/);

    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const dupes = ids.filter((id, index) => ids.indexOf(id) !== index);
    assert.deepEqual(dupes, [], `${page}: duplicate ids ${dupes.join(', ')}`);

    const images = tags(html, 'img');
    assert.ok(images.length > 0);
    for (const image of images) {
      assert.ok('alt' in attrs(image), `${page}: img missing alt: ${image.slice(0, 80)}`);
    }

    const buttonRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/g;
    let button;
    while ((button = buttonRe.exec(html))) {
      const a = attrs(`<button ${button[1]}>`);
      const text = button[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const name = a['aria-label'] || text;
      assert.ok(name && name.length > 1, `${page}: button without accessible name: ${button[0].slice(0, 90)}`);
    }

    const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/g;
    let anchor;
    while ((anchor = anchorRe.exec(html))) {
      const a = attrs(`<a ${anchor[1]}>`);
      const text = anchor[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      assert.ok(a['aria-label'] || text.length > 0, `${page}: anchor without accessible name: ${a.href}`);
      assert.ok(a.href !== undefined, `${page}: anchor without href`);
    }
  }
});

test('theme script is synchronous in head and site script is deferred', () => {
  for (const page of HTML_PAGES) {
    const html = readOut(page);
    const depth = page === '404.html' ? 0 : page.split('/').length - 1;
    const rel = page === '404.html' ? '/cove/' : depth > 0 ? '../'.repeat(depth) : './';
    const head = html.slice(0, html.indexOf('</head>'));
    assert.ok(head.includes(`<script src="${rel}assets/js/theme.js"></script>`), `${page}: sync theme.js in head`);
    assert.ok(!/<script src="[^"]*theme\.js"[^>]*(defer|async)/.test(html));
    assert.ok(html.includes(`<script src="${rel}assets/js/site.js" defer></script>`), `${page}: deferred site.js`);
    assert.ok(html.indexOf(`assets/js/theme.js`) < html.indexOf('assets/site.css'), `${page}: theme before CSS`);
  }
  const theme = readOut('assets/js/theme.js');
  assert.match(theme, /localStorage\.getItem\('cove-site-theme'\)/);
  assert.match(theme, /prefers-color-scheme: light/);
  assert.match(theme, /data-theme/);
  const css = readOut('assets/site.css');
  assert.ok(css.includes(':where([data-theme="light"]) a {'), 'light link colour must stay lower specificity than button classes');
  assert.ok(!/(^|\n)\[data-theme="light"\] a\s*\{/.test(css), 'light link colour must not override .btn--primary text');
});

test('internal links and local assets resolve; external links stay external', () => {
  for (const page of HTML_PAGES) {
    const html = readOut(page);
    const is404 = page === '404.html';
    const pageDir = is404 ? '' : posix.dirname(page) === '.' ? '' : posix.dirname(page);
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const refs = [];
    for (const tagName of ['a', 'link', 'script', 'img']) {
      for (const tag of tags(html, tagName)) {
        const a = attrs(tag);
        if (tagName === 'a' && a.href) refs.push(a.href);
        if (tagName === 'link' && a.href && a.rel !== 'canonical') refs.push(a.href);
        if (tagName === 'script' && a.src) refs.push(a.src);
        if (tagName === 'img' && a.src) refs.push(a.src);
      }
    }
    for (const raw of refs) {
      if (raw.startsWith('#')) {
        assert.ok(ids.has(raw.slice(1)), `${page}: missing local anchor ${raw}`);
        continue;
      }
      if (EXTERNAL.test(raw)) {
        assert.match(raw, /^https:\/\//, `${page}: external URL should be https: ${raw}`);
        continue;
      }
      assert.ok(!raw.startsWith('//'), `${page}: protocol-relative URL ${raw}`);
      const [withoutHash, hash = ''] = raw.split('#');
      const clean = withoutHash.split('?')[0];
      let target;
      if (clean.startsWith('/cove/')) {
        target = clean.slice('/cove/'.length);
      } else if (clean.startsWith('/')) {
        assert.fail(`${page}: root-absolute link outside /cove/ (${raw})`);
      } else {
        target = posix.normalize(posix.join(pageDir, clean));
      }
      if (target === '.' || target === './') target = '';
      let fsTarget = target;
      if (fsTarget === '') fsTarget = 'index.html';
      else if (fsTarget.endsWith('/')) fsTarget += 'index.html';
      else if (existsSync(join(OUT, fsTarget)) && statSync(join(OUT, fsTarget)).isDirectory()) {
        fsTarget += '/index.html';
      }
      const full = join(OUT, fsTarget);
      if (!result.downloadsIncluded && fsTarget.startsWith('downloads/')) {
        assert.ok(
          DOWNLOAD_NAMES.includes(fsTarget) ||
            ['downloads/SHA256SUMS.txt', 'downloads/release-manifest.json'].includes(fsTarget),
          `${page}: unexpected download link ${raw} -> ${fsTarget}`
        );
        continue;
      }
      assert.ok(existsSync(full), `${page}: broken link ${raw} (resolved to ${fsTarget})`);
      if (hash && fsTarget.endsWith('.html')) {
        const targetHtml = readOut(fsTarget);
        assert.ok(
          targetHtml.includes(`id="${hash}"`),
          `${page}: anchor #${hash} missing in ${fsTarget}`
        );
      }
    }
  }
});

test('no remote scripts, styles, fonts, images, analytics, or network code', () => {
  assert.equal(result.warnings.length > 0 && result.downloadsIncluded, false);
  for (const page of HTML_PAGES) {
    const html = readOut(page);
    const remoteAsset =
      /<(?:script|img|iframe|video|audio|source|embed|object)\b[^>]*\b(?:src|srcset|data)="(?:https?:)?\/\//i;
    assert.ok(!remoteAsset.test(html), `${page}: remote media/script tag found`);
    for (const tag of tags(html, 'link')) {
      const a = attrs(tag);
      if (a.rel === 'canonical') continue;
      assert.ok(!/^(https?:)?\/\//i.test(a.href || ''), `${page}: remote <link> ${a.href}`);
    }
    for (const tag of tags(html, 'form')) {
      assert.ok(!/^https?:/i.test(attrs(tag).action || ''), `${page}: remote form action`);
    }
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>(?![^<]*<\/script>)/i.test(html.replace(/<script type="application\/(ld\+json|json)"[\s\S]*?<\/script>/g, '')));
    assert.ok(!/javascript:/i.test(html), `${page}: javascript: URL`);
    assert.ok(!/fonts\.googleapis|fonts\.gstatic|googletagmanager|google-analytics|cdn\.jsdelivr|unpkg\.com|cdnjs\.cloudflare/i.test(html));
  }
  const css = readOut('assets/site.css');
  assert.ok(!/url\(\s*["']?(?:https?:)?\/\//i.test(css), 'CSS references a remote URL');
  assert.ok(!/@import\b/i.test(css), 'CSS uses @import');
  assert.ok(!/fonts\.googleapis|cdn\.jsdelivr|unpkg\.com/i.test(css));

  const js = readOut('assets/js/site.js');
  assert.ok(!/\bfetch\s*\(/.test(js), 'site.js must not call fetch');
  assert.ok(!/XMLHttpRequest|WebSocket|EventSource|sendBeacon/.test(js), 'site.js must not open network connections');
  assert.ok(!/https?:\/\/(?!github\.com\/DevAnimecx\/cove)/.test(js), 'site.js should not hardcode third-party URLs');
});

test('every page carries JSON-LD with a context and valid types', () => {
  for (const page of HTML_PAGES) {
    const html = readOut(page);
    const blocks = jsonLdBlocks(html);
    if (page === '404.html') {
      assert.equal(blocks.length, 0, '404 should not emit structured data');
      continue;
    }
    assert.ok(blocks.length > 0, `${page}: missing JSON-LD`);
    for (const block of blocks) {
      assert.equal(block['@context'], 'https://schema.org', `${page}: JSON-LD missing @context`);
      assert.ok(block['@type'] || block['@graph'], `${page}: JSON-LD empty`);
      for (const node of Array.isArray(block['@graph']) ? block['@graph'] : [block]) {
        assert.ok(node['@type'], `${page}: node missing @type`);
      }
    }
    const ldText = blocks.map((block) => JSON.stringify(block)).join(' ');
    assert.ok(!ldText.includes('unreleased'), `${page}: stale unreleased wording in JSON-LD`);
  }

  const homeTypes = allLdNodes(readOut('index.html')).map((node) => node['@type']);
  assert.ok(homeTypes.includes('WebSite'));
  assert.ok(homeTypes.includes('Person'));
  assert.ok(homeTypes.includes('SoftwareApplication'));
  const app = allLdNodes(readOut('index.html')).find((node) => node['@type'] === 'SoftwareApplication');
  assert.equal(app.softwareVersion, RELEASE.version);
  assert.equal(app.name, 'Cove');
  assert.equal(app.copyrightYear, 2027);
  assert.equal(app.offers.price, '0');
  assert.notEqual(app.installUrl, SITE.latestRelease, 'installUrl should point at the website install guide');

  const installTypes = allLdNodes(readOut('install/index.html')).map((node) => node['@type']);
  assert.ok(installTypes.includes('HowTo'));
  assert.ok(installTypes.includes('BreadcrumbList'));
  const howTo = allLdNodes(readOut('install/index.html')).find((node) => node['@type'] === 'HowTo');
  assert.equal(howTo.step.length, 5);

  const docsTypes = allLdNodes(readOut('docs/index.html')).map((node) => node['@type']);
  assert.ok(docsTypes.includes('TechArticle'));
  assert.ok(docsTypes.includes('BreadcrumbList'));

  const faqTypes = allLdNodes(readOut('faq/index.html')).map((node) => node['@type']);
  assert.equal(faqTypes.filter((type) => type === 'FAQPage').length, 1);
  assert.ok(faqTypes.includes('BreadcrumbList'));
});

test('FAQ visible answers and JSON-LD share one source of truth', () => {
  const html = readOut('faq/index.html');
  const faqNode = allLdNodes(html).find((node) => node['@type'] === 'FAQPage');
  assert.equal(faqNode.mainEntity.length, FAQ.length);
  assert.equal(FAQ.length, 19);
  for (let i = 0; i < FAQ.length; i += 1) {
    const item = FAQ[i];
    assert.equal(faqNode.mainEntity[i].name, item.q);
    assert.equal(faqNode.mainEntity[i].acceptedAnswer.text, item.a);
    assert.ok(html.includes(`id="${item.id}"`), `FAQ page missing anchor ${item.id}`);
    assert.ok(html.includes(`<h3>${item.q.replaceAll('&', '&amp;').replaceAll("'", '&#39;')}</h3>`) || html.includes(item.q.replaceAll('&', '&amp;').replaceAll('’', '’')), `FAQ page missing question ${item.q}`);
    assert.ok(html.includes(item.a.replaceAll('&', '&amp;').replaceAll("'", '&#39;')) || html.includes(item.a), `FAQ page missing answer for ${item.id}`);
  }
  for (const group of ['basics', 'privacy', 'offline', 'install', 'features', 'ai']) {
    assert.ok(html.includes(`id="faq-${group}"`), `FAQ group missing: ${group}`);
  }
});

test('root structured-data and llms files are in sync with the site sources', () => {
  const files = expectedSeoFiles();
  for (const [rel, expected] of Object.entries(files)) {
    assert.ok(existsSync(join(ROOT, rel)), `missing root ${rel}`);
    assert.equal(readRoot(rel), expected, `${rel} is out of sync — run npm run sync:seo`);
  }
  const structured = JSON.parse(readRoot('assets/seo/structured-data.json'));
  assert.deepEqual(structured, buildStructuredData());
  const app = structured['@graph'].find((node) => node['@type'] === 'SoftwareApplication');
  assert.equal(app.softwareVersion, RELEASE.version);
  assert.equal(app.dateModified, RELEASE.date);
  assert.equal(app.copyrightYear, 2027);
  assert.ok(!JSON.stringify(structured).includes('unreleased'));
  assert.ok(!JSON.stringify(structured).includes('v0.1.3'));
  const faqNode = structured['@graph'].find((node) => node['@type'] === 'FAQPage');
  assert.equal(faqNode.mainEntity.length, FAQ.length);
  assert.ok(app.featureList.length >= 20);
  assert.ok(app.featureList.every((line) => !/Horizon M\d on main/i.test(line)));
});

test('llms.txt, llms-full.txt, facts.json, sitemap, robots, and feed are complete', () => {
  const llms = readOut('llms.txt');
  const llmsFull = readOut('llms-full.txt');
  const facts = JSON.parse(readOut('facts.json'));
  for (const text of [llms, llmsFull]) {
    assert.match(text, /^# Cove/m);
    assert.ok(text.includes(`${SITE.origin}/`));
    assert.ok(text.includes('1.0.0'));
    assert.ok(text.includes('2027 Edition'));
    assert.ok(text.includes('Apache-2.0'));
    assert.ok(!/unreleased after|pre-1\.0|none deployed/i.test(text));
  }
  assert.ok(llms.includes('## Canonical facts'));
  assert.ok(llms.includes('## Pages'));
  assert.ok(llms.includes('llms-full.txt'));
  assert.ok(llmsFull.includes('## 6. FAQ (all 19 answers)'));
  assert.ok(llmsFull.includes('139.4 KB'));
  assert.ok(llmsFull.includes('cove-chrome-mv3-v1.0.0.zip'));
  for (const item of FAQ) assert.ok(llmsFull.includes(item.a), `llms-full missing answer ${item.id}`);

  assert.deepEqual(facts, buildFactsJson());
  assert.equal(facts.version, '1.0.0');
  assert.equal(facts.edition, '2027 Edition');
  assert.equal(facts.website, `${SITE.origin}/`);
  assert.equal(facts.releaseAssets.chrome, 'downloads/cove-chrome-mv3-v1.0.0.zip');
  assert.equal(facts.metrics.initialPath.value, 139.4);
  assert.equal(facts.metrics.everywhereEntry.value, 41.5);
  assert.equal(facts.verification.unitTests, 149);
  assert.deepEqual(JSON.parse(readOut('facts.json')), buildFactsJson());
  assert.deepEqual(JSON.parse(readOut('structured-data.json')), buildStructuredData());

  const sitemap = readOut('sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 7);
  assert.ok(locs.includes(`${SITE.origin}/`));
  assert.ok(locs.includes(`${SITE.origin}/install/`));
  assert.ok(locs.every((loc) => !loc.includes('404')));
  assert.ok(sitemap.includes(`<lastmod>${RELEASE.date}</lastmod>`));

  const robots = readOut('robots.txt');
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `robots missing ${bot}`);
  }
  assert.ok(robots.includes(`Sitemap: ${SITE.origin}/sitemap.xml`));
  assert.ok(!/Disallow:\s*\//.test(robots), 'robots must not block all crawlers');

  const feed = readOut('feed.xml');
  assert.match(feed, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom"/);
  assert.equal((feed.match(/<entry>/g) || []).length, 4);
  assert.ok(feed.includes(`<id>${SITE.origin}/feed.xml</id>`));
  assert.ok(feed.includes(`${RELEASE.date}T00:00:00Z`));
  assert.ok(feed.includes('Cove 1.0.0'));
  assert.equal((feed.match(/<entry>/g) || []).length, (feed.match(/<\/entry>/g) || []).length);

  const security = readOut('.well-known/security.txt');
  assert.match(security, /^Contact: https:\/\//m);
  assert.match(security, /^Expires: \d{4}-\d{2}-\d{2}T/m);
  assert.match(security, /^Policy: https:\/\//m);
  assert.ok(readOut('humans.txt').includes('Cove'));
});

test('home page includes launch effects, product proof, gallery, and install strip', () => {
  const html = readOut('index.html');
  for (const hook of [
    'data-horizon',
    'data-reveal',
    'data-spotlight',
    'data-tilt',
    'data-count',
    'data-gallery',
    'data-gallery-thumb',
    'data-gallery-expand',
    'data-lightbox',
    'data-scroll-progress',
    'data-theme-toggle',
    'data-to-top',
    'data-copy-target'
  ]) {
    assert.ok(html.includes(hook), `home missing ${hook}`);
  }
  assert.ok((html.match(/data-gallery-thumb/g) || []).length >= 6);
  assert.ok(html.includes('Cove 1.0.0 “Horizon”'));
  assert.ok(html.includes('2027 Edition'));
  assert.ok(html.includes('© 2026–2027 DevAnimecx &amp; Cove Contributors'));
  assert.ok(html.includes('139.4'));
  assert.ok(html.includes('289.2'));
  assert.ok(html.includes('data-count="139.4"'));
  assert.ok(html.includes('progress class="meter" value="139.4" max="140"'));
  assert.ok(html.includes(`downloads/${FACTS.releaseAssets.chrome}`));
  assert.ok(html.includes(`downloads/${FACTS.releaseAssets.firefox}`));
  assert.ok(html.includes('Stillwater'));
  assert.ok(html.includes('Everywhere'));
  assert.ok(html.includes('No account'));
  assert.ok(html.includes('not a formal WCAG audit') || html.includes('not a formal WCAG audit.'));
  assert.ok(html.includes('llms.txt'));
  assert.ok(!/unreleased|pre-1\.0|v0\.1\.3 is/i.test(html));

  const css = readOut('assets/site.css');
  assert.ok(css.includes('@font-face'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('.reveal-ready [data-reveal]'));
  assert.ok(css.includes('url("./fonts/inter.woff2")'));
  assert.ok(!/@import/.test(css));
  const js = readOut('assets/js/site.js');
  assert.ok(js.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
  assert.ok(js.includes('requestAnimationFrame'));
  assert.ok(js.includes("getContext('2d')"));
  assert.ok(js.includes('IntersectionObserver'));
  assert.ok(js.includes('showModal'));
});

test('install page ships the wizard data, one-line commands, and honest checksum fallback', () => {
  const html = readOut('install/index.html');
  for (const hook of ['data-install', 'data-browser-choice="chrome"', 'data-browser-choice="firefox"', 'data-os-choice="windows"', 'data-os-choice="macos"', 'data-os-choice="linux"', 'data-install-reset', 'id="install-data"', 'id="install-command"', 'id="install-verify"']) {
    assert.ok(html.includes(hook), `install page missing ${hook}`);
  }
  const raw = (html.match(/<script type="application\/json" id="install-data">([\s\S]*?)<\/script>/) || [])[1];
  assert.ok(raw, 'install-data JSON missing');
  assert.ok(!raw.includes('</script>'));
  const data = JSON.parse(raw);
  assert.equal(data.version, '1.0.0');
  assert.equal(data.origin, SITE.origin);
  assert.equal(data.artifacts.chromium.filename, FACTS.releaseAssets.chrome);
  assert.equal(data.artifacts.firefox.filename, FACTS.releaseAssets.firefox);
  for (const key of ['chromium', 'firefox']) {
    const artifact = data.artifacts[key];
    if (result.downloadsIncluded) {
      assert.match(artifact.sha256, /^[0-9a-f]{64}$/);
      assert.ok(artifact.sizeLabel);
    } else {
      assert.equal(artifact.sha256, null);
      assert.equal(artifact.sizeLabel, null);
    }
  }
  const js = readOut('assets/js/site.js');
  assert.ok(js.includes('Invoke-WebRequest'));
  assert.ok(js.includes('Expand-Archive'));
  assert.ok(js.includes('curl -fL'));
  assert.ok(js.includes('unzip -o'));
  assert.ok(js.includes('shasum -a 256'));
  assert.ok(js.includes('sha256sum /tmp/cove.zip'));
  assert.ok(js.includes('Get-FileHash'));
  assert.ok(js.includes('about:debugging#/runtime/this-firefox'));
  assert.ok(js.includes("chrome://extensions"));
  assert.ok(js.includes("brave://extensions"));
  assert.ok(js.includes("arc://extensions"));
  assert.ok(js.includes("edge://extensions"));
  assert.ok(
    html.includes('not on the Chrome Web Store') || html.includes('not on the Chrome Web Store or Firefox Add-ons yet')
  );
  assert.ok(html.includes('Cove Everywhere is separate'));
  assert.ok(html.includes('release-manifest.json'));
  assert.ok(html.includes('SHA256SUMS.txt'));
});

test('privacy page includes the complete ledger essentials and site privacy note', () => {
  const html = readOut('privacy/index.html');
  for (const needle of [
    'api.github.com/repos/DevAnimecx/cove/releases/latest',
    'api.open-meteo.com',
    'geocoding-api.open-meteo.com',
    'duckduckgo.com/ac/',
    'google.com/s2/favicons',
    'icons.duckduckgo.com',
    'api.spaceflightnewsapi.net',
    'dev.to',
    'hn.algolia.com',
    'images.unsplash.com',
    'declarativeNetRequestWithHostAccess',
    'cove:mind-key',
    'cove_github_update_cache_v1',
    'No in-product switch',
    '12,000 characters',
    'Confirm write',
    'no cookies',
    'cove-site-theme',
    'cove-install-progress-v1',
    'not a formal WCAG audit'
  ]) {
    assert.ok(html.includes(needle), `privacy page missing ${needle}`);
  }
  assert.ok(!/network-silent by default” product/i.test(html) || html.includes('not a “network-silent by default” product'));
  assert.ok(html.includes('Cove Everywhere'));
});

test('docs, compare, changelog, and 404 pages carry the expected sections and facts', () => {
  const docs = readOut('docs/index.html');
  for (const id of ['build', 'verify', 'everywhere', 'privacy', 'accessibility', 'documents']) {
    assert.ok(docs.includes(`id="${id}"`), `docs missing #${id}`);
  }
  assert.ok(docs.includes('npm run build:site'));
  assert.ok(docs.includes('npm run test:site'));
  assert.ok(docs.includes('node_modules'));
  assert.ok(docs.includes('not a formal WCAG audit'));
  assert.ok(docs.includes('dist-everywhere/'));
  assert.ok(docs.includes('149 unit tests'));
  assert.ok(docs.includes('41 Playwright'));

  const compare = readOut('compare/index.html');
  assert.ok(compare.includes('Where Cove is weaker'));
  assert.ok(compare.includes('Default browser new tab'));
  assert.ok(compare.includes('Cloud RSS reader'));
  assert.ok(compare.includes('Dedicated focus app'));
  assert.ok(compare.includes('not a benchmark'));
  assert.ok(compare.includes('Manual install in 1.0.0'));
  assert.ok(compare.includes('Five locales'));

  const changelog = readOut('changelog/index.html');
  assert.ok(changelog.includes('Cove 1.0 “Horizon”'));
  assert.ok(changelog.includes(RELEASE.dateLabel));
  assert.ok(changelog.includes('0.1.3'));
  assert.ok(changelog.includes('0.1.2'));
  assert.ok(changelog.includes('0.1.1'));
  assert.ok(changelog.includes('Upgrading from 0.1.3'));
  assert.ok(changelog.includes(`downloads/${FACTS.releaseAssets.chrome}`));
  assert.ok(changelog.includes("lazy-loaded <strong>Cove tools</strong> panel (2.6 KB)"));
  assert.ok(changelog.includes(`${VERIFICATION.unitTests} unit tests`));
  assert.ok(!changelog.includes('## [Unreleased]'));

  const notFound = readOut('404.html');
  assert.ok(notFound.includes('href="/cove/"'));
  assert.ok(notFound.includes('href="/cove/install/"'));
  assert.ok(notFound.includes('href="/cove/assets/site.css"'));
  assert.ok(notFound.includes('noindex'));
});

test('site copy avoids stale pre-release and dead-domain claims', () => {
  const stale = [
    /unreleased after/i,
    /v0\.1\.3 is the last/i,
    /last tagged release/i,
    /pre-1\.0 (?:build|release|version)/i,
    /none deployed/i,
    /appcove\.vercel\.app/i,
    /cove-chrome-mv3-v0\.1\.\d\.zip/i,
    /Horizon M\d on main/i,
    /current `?main`? build/i
  ];
  for (const rel of [
    ...HTML_PAGES,
    'llms.txt',
    'llms-full.txt',
    'facts.json',
    'structured-data.json',
    'feed.xml'
  ]) {
    const text = readOut(rel);
    for (const pattern of stale) {
      assert.ok(!pattern.test(text), `${rel} contains stale copy matching ${pattern}`);
    }
  }
});

test('resolveArtifacts validates manifest version and missing files', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'cove-site-fixture-'));
  try {
    const releases = join(tmp, 'releases');
    mkdirSync(releases, { recursive: true });
    const version = '9.9.9';
    const names = {
      chrome: `cove-chrome-mv3-v${version}.zip`,
      firefox: `cove-firefox-mv3-v${version}.zip`,
      source: `cove-github-source-v${version}.zip`
    };
    for (const name of Object.values(names)) writeFileSync(join(releases, name), `fake ${name}`);
    const manifest = {
      version,
      releasedAt: '2026-01-01',
      license: 'Apache-2.0',
      artifacts: Object.fromEntries(
        Object.entries(names).map(([key, filename]) => [
          key,
          { filename, bytes: 10, sizeLabel: '0.01 MB', sha256: 'a'.repeat(64) }
        ])
      )
    };
    writeFileSync(join(releases, 'release-manifest.json'), JSON.stringify(manifest, null, 2));

    const good = resolveArtifacts({ root: tmp, version, requireDownloads: true });
    assert.equal(good.manifestUsable, true);
    assert.equal(good.artifacts.chrome.filename, names.chrome);
    assert.equal(good.artifacts.chrome.sha256, 'a'.repeat(64));
    assert.deepEqual(good.warnings, []);

    manifest.version = '0.0.1';
    writeFileSync(join(releases, 'release-manifest.json'), JSON.stringify(manifest, null, 2));
    const fallback = resolveArtifacts({ root: tmp, version, requireDownloads: false });
    assert.equal(fallback.manifestUsable, false);
    assert.equal(fallback.artifacts.chrome.filename, names.chrome);
    assert.equal(fallback.artifacts.chrome.sha256, null);
    assert.ok(fallback.warnings.some((warning) => warning.includes('release-manifest.json is for 0.0.1')));
    assert.throws(
      () => resolveArtifacts({ root: tmp, version, requireDownloads: true }),
      /COVE_REQUIRE_DOWNLOADS=1/
    );

    rmSync(join(releases, 'release-manifest.json'));
    const noManifest = resolveArtifacts({ root: tmp, version, requireDownloads: false });
    assert.equal(noManifest.manifestUsable, false);
    assert.deepEqual(noManifest.warnings, []);
    assert.throws(
      () => resolveArtifacts({ root: tmp, version, requireDownloads: true }),
      /COVE_REQUIRE_DOWNLOADS=1/
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('release archives are copied and checksum-verified when built', (t) => {
  const pkg = JSON.parse(readRoot('package.json'));
  const manifestPath = join(ROOT, 'releases', 'release-manifest.json');
  let manifest = null;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch {
    manifest = null;
  }
  const ready =
    manifest &&
    manifest.version === pkg.version &&
    ['chrome', 'firefox', 'source'].every((key) => {
      const entry = manifest.artifacts && manifest.artifacts[key];
      return entry && existsSync(join(ROOT, 'releases', entry.filename));
    });
  if (!ready) {
    t.skip(`v${pkg.version} release archives are not built yet`);
    return;
  }
  const out2 = mkdtempSync(join(tmpdir(), 'cove-site-downloads-'));
  try {
    const built = buildSite({ outDir: out2, requireDownloads: true });
    assert.equal(built.downloadsIncluded, true);
    assert.equal(built.warnings.length, 0);
    for (const key of ['chrome', 'firefox', 'source']) {
      const entry = manifest.artifacts[key];
      const builtFile = join(out2, 'downloads', entry.filename);
      const releaseFile = join(ROOT, 'releases', entry.filename);
      assert.ok(existsSync(builtFile), `missing ${entry.filename} in site downloads`);
      assert.equal(sha256File(builtFile), entry.sha256, `${entry.filename} digest`);
      assert.equal(statSync(builtFile).size, entry.bytes, `${entry.filename} size`);
      assert.equal(sha256File(releaseFile), entry.sha256);
      assert.ok(builtFile && entry.filename.includes(`v${pkg.version}`));
    }
    const html = readFileSync(join(out2, 'install', 'index.html'), 'utf8');
    assert.ok(html.includes(manifest.artifacts.chrome.sha256), 'install page should list the Chrome SHA-256');
    assert.ok(html.includes(manifest.artifacts.chrome.sizeLabel));
    assert.ok(existsSync(join(out2, 'downloads', 'SHA256SUMS.txt')));
    assert.deepEqual(
      JSON.parse(readFileSync(join(out2, 'downloads', 'release-manifest.json'), 'utf8')),
      manifest
    );
    assert.equal(readFileSync(join(out2, 'downloads', 'SHA256SUMS.txt'), 'utf8'), readRoot('releases/SHA256SUMS.txt'));
  } finally {
    rmSync(out2, { recursive: true, force: true });
  }
});
