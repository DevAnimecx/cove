#!/usr/bin/env node
/**
 * Build the Cove static website into site-dist/.
 *
 * The output is dependency-free static HTML/CSS/JS: no remote fonts, scripts,
 * images, or analytics. Pages are rendered from site/pages/*.mjs; structured
 * data, llms files, sitemap, robots, and Atom feed are generated from the same
 * canonical facts so the site cannot drift from itself.
 *
 * Usage:
 *   node scripts/build-site.mjs
 *   COVE_REQUIRE_DOWNLOADS=1 node scripts/build-site.mjs   # fail if release ZIPs are missing/stale
 */
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SITE, RELEASE, FACTS } from '../site/data/facts.mjs';
import { renderLayout, esc } from '../site/layout.mjs';
import { buildStructuredData } from '../site/seo.mjs';
import { renderLlmsTxt, renderLlmsFullTxt, buildFactsJson } from '../site/llms.mjs';
import { renderHome } from '../site/pages/home.mjs';
import { renderInstall } from '../site/pages/install.mjs';
import { renderPrivacy } from '../site/pages/privacy.mjs';
import { renderDocs } from '../site/pages/docs.mjs';
import { renderChangelog } from '../site/pages/changelog.mjs';
import { renderCompare } from '../site/pages/compare.mjs';
import { renderFaq } from '../site/pages/faq.mjs';
import { renderNotFound } from '../site/pages/not-found.mjs';

const scriptRoot = resolve(import.meta.dirname, '..');

const RENDERERS = [
  renderHome,
  renderInstall,
  renderPrivacy,
  renderDocs,
  renderChangelog,
  renderCompare,
  renderFaq,
  renderNotFound
];

const INDEXABLE_PAGES = [
  { path: '', priority: '1.0', changefreq: 'weekly' },
  { path: 'install/', priority: '0.9', changefreq: 'monthly' },
  { path: 'privacy/', priority: '0.8', changefreq: 'monthly' },
  { path: 'docs/', priority: '0.8', changefreq: 'monthly' },
  { path: 'compare/', priority: '0.7', changefreq: 'monthly' },
  { path: 'faq/', priority: '0.7', changefreq: 'monthly' },
  { path: 'changelog/', priority: '0.6', changefreq: 'monthly' }
];

const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'DuckAssistBot',
  'Amazonbot',
  'meta-externalagent'
];

function expectedArtifacts(version) {
  return {
    chrome: { filename: `cove-chrome-mv3-v${version}.zip`, sizeLabel: null, sha256: null, bytes: null },
    firefox: { filename: `cove-firefox-mv3-v${version}.zip`, sizeLabel: null, sha256: null, bytes: null },
    source: { filename: `cove-github-source-v${version}.zip`, sizeLabel: null, sha256: null, bytes: null }
  };
}

/**
 * Resolve release artifact metadata. Uses releases/release-manifest.json only when
 * its version matches package.json and every referenced ZIP exists on disk.
 */
export function resolveArtifacts({ root = scriptRoot, version, requireDownloads = false } = {}) {
  const expected = expectedArtifacts(version);
  const releasesDir = join(root, 'releases');
  const manifestPath = join(releasesDir, 'release-manifest.json');
  const warnings = [];
  let manifest = null;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch {
    manifest = null;
  }

  const manifestMatches =
    manifest &&
    manifest.version === version &&
    ['chrome', 'firefox', 'source'].every((key) => {
      const entry = manifest.artifacts && manifest.artifacts[key];
      return (
        entry &&
        entry.filename === expected[key].filename &&
        existsSync(join(releasesDir, entry.filename)) &&
        typeof entry.sha256 === 'string' &&
        entry.sha256.length === 64
      );
    });

  let artifacts = expected;
  let manifestUsable = false;
  if (manifestMatches) {
    manifestUsable = true;
    artifacts = Object.fromEntries(
      ['chrome', 'firefox', 'source'].map((key) => {
        const entry = manifest.artifacts[key];
        return [
          key,
          {
            filename: entry.filename,
            sizeLabel: entry.sizeLabel,
            sha256: entry.sha256,
            bytes: entry.bytes
          }
        ];
      })
    );
  } else {
    for (const key of ['chrome', 'firefox', 'source']) {
      const file = join(releasesDir, expected[key].filename);
      if (!existsSync(file)) {
        warnings.push(`Missing release archive: releases/${expected[key].filename}`);
      }
    }
    if (manifest && manifest.version !== version) {
      warnings.push(`releases/release-manifest.json is for ${manifest.version}, expected ${version}`);
    }
    if (requireDownloads) {
      throw new Error(
        `COVE_REQUIRE_DOWNLOADS=1 but v${version} release archives/manifest are not built. ` +
          `Run "npm run build" first.\n${warnings.join('\n')}`
      );
    }
  }

  return { artifacts, manifestUsable, warnings, releasesDir };
}

function sha256File(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function xmlEscape(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function renderSitemap() {
  const urls = INDEXABLE_PAGES.map((page) => {
    const loc = `${SITE.origin}/${page.path}`;
    return `  <url>
    <loc>${xmlEscape(loc)}</loc>
    <lastmod>${RELEASE.date}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function renderRobots() {
  return `# Cove website robots policy — ${SITE.origin}/
# Search engines and AI assistants are welcome. Cite canonical facts from llms.txt and facts.json.
User-agent: *
Allow: /

# Explicitly allowed AI search, assistant, and training crawlers
User-agent: ${AI_CRAWLERS.join('\nUser-agent: ')}
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml
# AI / answer-engine resources:
# ${SITE.origin}/llms.txt
# ${SITE.origin}/llms-full.txt
# ${SITE.origin}/facts.json
# ${SITE.origin}/structured-data.json
`;
}

const FEED_ENTRIES = [
  {
    id: `${SITE.origin}/changelog/#v1`,
    title: `${SITE.releaseTitle} — initial stable release`,
    link: `${SITE.origin}/changelog/`,
    updated: RELEASE.date,
    summary:
      'Cove 1.0.0 “Horizon” ships the complete Horizon program (M0–M8): split budgets, Stillwater, Rooms, Layout 2.0, Worlds and Studio Gallery, workspace-aware tabs and sessions, Quick Capture, Sidekick, Focus Review, Deep Brown Noise, Library, optional off-by-default Cove Mind, Welcome tour, separate Cove Everywhere PWA, cleaner dock, and the 2027 Edition website.'
  },
  {
    id: `${SITE.origin}/changelog/#v0-1-3`,
    title: 'Cove 0.1.3 — search provider studio and instant answers',
    link: `${SITE.origin}/changelog/`,
    updated: '2026-10-28',
    summary:
      'Search provider presets, bang aliases and suffix bangs, custom provider editing, local instant answers, Terser minification, and Focus Sound naming.'
  },
  {
    id: `${SITE.origin}/changelog/#v0-1-2`,
    title: 'Cove 0.1.2 — GitHub release updates and canonical archives',
    link: `${SITE.origin}/changelog/`,
    updated: '2026-10-28',
    summary:
      'GitHub release update checker with a six-hour cache, canonical latest-download ZIP names, sanitising SafeHtml, and Firefox 140+ packaging.'
  },
  {
    id: `${SITE.origin}/changelog/#v0-1-1`,
    title: 'Cove 0.1.1 — Discover, reader, focus sound, and Smart Engine',
    link: `${SITE.origin}/changelog/`,
    updated: '2026-10-27',
    summary:
      'First public feature build: Midnight Cobalt theme, Cove Discover, IndexedDB news cache, Story Brief and reader, procedural sound engine, Smart Engine, bundled fonts, and Settings Studio.'
  }
];

function renderFeed() {
  const entries = FEED_ENTRIES.map(
    (entry) => `  <entry>
    <id>${xmlEscape(entry.id)}</id>
    <title>${xmlEscape(entry.title)}</title>
    <link href="${xmlEscape(entry.link)}" rel="alternate" type="text/html"/>
    <updated>${entry.updated}T00:00:00Z</updated>
    <summary>${xmlEscape(entry.summary)}</summary>
  </entry>`
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
  <id>${SITE.origin}/feed.xml</id>
  <title>Cove release notes</title>
  <subtitle>Release feed for ${xmlEscape(SITE.releaseTitle)}</subtitle>
  <link href="${SITE.origin}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE.origin}/changelog/" rel="alternate" type="text/html"/>
  <updated>${RELEASE.date}T00:00:00Z</updated>
  <author>
    <name>${xmlEscape(SITE.author)}</name>
    <uri>${xmlEscape(SITE.authorUrl)}</uri>
  </author>
  <rights>© ${xmlEscape(RELEASE.copyright)} DevAnimecx &amp; Cove Contributors · Apache-2.0</rights>
${entries}
</feed>
`;
}

function copyInto(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

function writeOut(outDir, relPath, contents) {
  const target = join(outDir, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents, 'utf8');
}

/**
 * Build the site into outDir.
 * @param {{ outDir?: string, root?: string, requireDownloads?: boolean }} options
 */
export function buildSite(options = {}) {
  const root = options.root || scriptRoot;
  const outDir = options.outDir || join(root, 'site-dist');
  const requireDownloads =
    options.requireDownloads === undefined
      ? process.env.COVE_REQUIRE_DOWNLOADS === '1'
      : Boolean(options.requireDownloads);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const version = pkg.version;
  if (version !== RELEASE.version) {
    throw new Error(`Version drift: package.json is ${version}, site facts expect ${RELEASE.version}`);
  }

  const { artifacts, manifestUsable, warnings, releasesDir } = resolveArtifacts({ root, version, requireDownloads });

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  // Static local assets only.
  cpSync(join(root, 'public', 'fonts'), join(outDir, 'assets', 'fonts'), { recursive: true });
  cpSync(join(root, 'public', 'icons'), join(outDir, 'assets', 'icons'), { recursive: true });
  cpSync(join(root, 'assets', 'screenshots'), join(outDir, 'assets', 'img', 'screenshots'), { recursive: true });
  copyInto(
    join(root, 'assets', 'readme', 'social-preview-1280x640.png'),
    join(outDir, 'assets', 'img', 'social-preview.png')
  );
  copyInto(join(root, 'site', 'assets', 'site.css'), join(outDir, 'assets', 'site.css'));
  copyInto(join(root, 'site', 'assets', 'js', 'theme.js'), join(outDir, 'assets', 'js', 'theme.js'));
  copyInto(join(root, 'site', 'assets', 'js', 'site.js'), join(outDir, 'assets', 'js', 'site.js'));

  // Render pages.
  const ctx = { artifacts, version, origin: SITE.origin };
  const pages = RENDERERS.map((render) => render(ctx));
  for (const page of pages) {
    const html = renderLayout(page, ctx);
    writeOut(outDir, page.out, html);
  }

  // Release downloads: only when manifest matches package version.
  const copiedDownloads = [];
  if (manifestUsable) {
    for (const key of ['chrome', 'firefox', 'source']) {
      const artifact = artifacts[key];
      const source = join(releasesDir, artifact.filename);
      const target = join(outDir, 'downloads', artifact.filename);
      copyInto(source, target);
      const actualSha = sha256File(source);
      if (actualSha !== artifact.sha256) {
        throw new Error(`Checksum drift for ${artifact.filename}: manifest ${artifact.sha256} vs file ${actualSha}`);
      }
      copiedDownloads.push(`downloads/${artifact.filename}`);
    }
    for (const name of ['SHA256SUMS.txt', 'release-manifest.json']) {
      const source = join(releasesDir, name);
      if (!existsSync(source)) throw new Error(`Missing releases/${name}`);
      copyInto(source, join(outDir, 'downloads', name));
      copiedDownloads.push(`downloads/${name}`);
    }
  } else {
    mkdirSync(join(outDir, 'downloads'), { recursive: true });
  }

  // Generated answer-engine, crawler, and discovery files.
  writeOut(outDir, 'llms.txt', renderLlmsTxt());
  writeOut(outDir, 'llms-full.txt', renderLlmsFullTxt());
  writeOut(outDir, 'facts.json', `${JSON.stringify(buildFactsJson(), null, 2)}\n`);
  writeOut(outDir, 'structured-data.json', `${JSON.stringify(buildStructuredData(), null, 2)}\n`);
  writeOut(outDir, 'sitemap.xml', renderSitemap());
  writeOut(outDir, 'robots.txt', renderRobots());
  writeOut(outDir, 'feed.xml', renderFeed());
  writeOut(outDir, '.nojekyll', '');

  const humansPath = join(root, 'humans.txt');
  if (existsSync(humansPath)) copyInto(humansPath, join(outDir, 'humans.txt'));
  const securityPath = join(root, '.well-known', 'security.txt');
  if (existsSync(securityPath)) copyInto(securityPath, join(outDir, '.well-known', 'security.txt'));

  const result = {
    outDir,
    version,
    pages: pages.map((page) => page.out),
    artifacts,
    downloadsIncluded: manifestUsable,
    copiedDownloads,
    warnings
  };
  return result;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const result = buildSite();
    console.log(`\n✓ Cove v${result.version} website built → ${result.outDir}`);
    console.log(`  Pages: ${result.pages.length} (${result.pages.join(', ')})`);
    console.log(
      result.downloadsIncluded
        ? `  Downloads: ${result.copiedDownloads.length} files from v${result.version} release manifest (SHA-256 verified)`
        : `  Downloads: pending — v${result.version} release archives are not built yet`
    );
    for (const warning of result.warnings) console.warn(`  ! ${warning}`);
    console.log('');
  } catch (error) {
    console.error(`✗ Site build failed: ${error.message}`);
    process.exitCode = 1;
  }
}
