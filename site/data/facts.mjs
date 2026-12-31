/**
 * Canonical public facts for the Cove website, structured data, and AI answer files.
 * Keep this file aligned with package.json, README.md, docs/, and the release manifest.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

export const SITE = {
  origin: 'https://devanimecx.github.io/cove',
  name: 'Cove',
  tagline: 'Your calm corner of the web.',
  edition: '2027 Edition',
  codename: 'Horizon',
  releaseTitle: 'Cove 1.0 “Horizon” — 2027 Edition',
  license: 'Apache-2.0',
  author: 'DevAnimecx',
  authorUrl: 'https://github.com/DevAnimecx',
  repo: 'https://github.com/DevAnimecx/cove',
  releases: 'https://github.com/DevAnimecx/cove/releases',
  latestRelease: 'https://github.com/DevAnimecx/cove/releases/latest',
  issues: 'https://github.com/DevAnimecx/cove/issues',
  discussions: 'https://github.com/DevAnimecx/cove/discussions',
  securityAdvisories: 'https://github.com/DevAnimecx/cove/security/advisories/new',
  privacyPolicy: 'https://github.com/DevAnimecx/cove/blob/main/docs/privacy.md',
  securityPolicy: 'https://github.com/DevAnimecx/cove/blob/main/SECURITY.md',
  changelog: 'https://github.com/DevAnimecx/cove/blob/main/CHANGELOG.md',
  docs: 'https://github.com/DevAnimecx/cove/blob/main/docs/README.md'
};

export const RELEASE = {
  version: pkg.version,
  tag: `v${pkg.version}`,
  date: '2026-12-29',
  dateLabel: 'December 29, 2026',
  copyright: '2026–2027',
  title: `Cove ${pkg.version} “Horizon”`,
  edition: '2027 Edition',
  codename: 'Horizon',
  settingsSchema: 11,
  backupSchema: 8,
  smartEngineMemory: 4,
  settingsSections: 12,
  browsers: 'Chrome, Brave, Arc, Edge · Firefox 140+ and Zen',
  network: 'No account, no analytics, no Cove server',
  price: 'Free and open source (Apache-2.0)'
};

export const METRICS = {
  initialPath: { value: '139.3', unit: 'KB', limit: '140 KB', label: 'Initial new-tab path', note: 'gzipped JS + CSS' },
  largestLazy: { value: '30.0', unit: 'KB', limit: '45 KB', label: 'Largest lazy surface', note: 'Settings Studio' },
  everywhereEntry: { value: '41.6', unit: 'KB', limit: '45 KB', label: 'Everywhere entry', note: '37.2 JS + 4.4 CSS' },
  background: { value: '1.7', unit: 'KB', limit: '10 KB', label: 'Background worker', note: 'MV3 service worker' },
  totalRuntime: { value: '289.2', unit: 'KB', limit: '320 KB', label: 'Total runtime', note: 'including Everywhere' },
  serviceWorker: { value: '0.7', unit: 'KB', limit: '—', label: 'Everywhere service worker', note: 'generated precache' }
};

export const VERIFICATION = {
  unitTests: 149,
  unitFiles: 21,
  coreAudits: 3,
  e2eTests: 41,
  visualBaselines: 6,
  playwrightTotal: 47
};

export const FACTS = {
  name: 'Cove',
  alternateName: 'Cove New Tab',
  version: RELEASE.version,
  edition: RELEASE.edition,
  codename: RELEASE.codename,
  releaseDate: RELEASE.date,
  license: SITE.license,
  createdBy: SITE.author,
  website: `${SITE.origin}/`,
  repository: SITE.repo,
  description:
    'Cove is a free, open-source, local-first browser new tab extension for Chromium and Firefox that combines a calm workspace, curated RSS reading, an offline article reader, focus tools, procedural audio, optional off-by-default AI (Cove Mind), and a separate offline PWA companion (Cove Everywhere).',
  quickAnswer:
    'Cove is a free, open-source, local-first browser new tab extension that replaces the default start page with a calm workspace, a curated RSS newsroom, an offline reader, and focus tools. It requires no account, includes no analytics or Cove server, and is licensed under Apache-2.0.',
  browsers: ['Chrome', 'Brave', 'Arc', 'Edge', 'Firefox 140+', 'Zen'],
  metrics: METRICS,
  verification: VERIFICATION,
  dataStorage: 'chrome.storage.local and IndexedDB in the browser profile; JSON backup export/import (backup schema v8, settings schema v11)',
  network: {
    silent: false,
    summary:
      'Several network features are on by default (Discover feeds, RSS widget, weather, live search suggestions, favicons, read-later metadata, and an installed-extension GitHub release check cached for six hours). Each can be turned off except the read-only GitHub release check. Cove Mind is off by default. Cove Everywhere makes no network calls.',
    endpoints: [
      '11 curated publisher RSS/Atom feeds + 3 keyless APIs (Spaceflight News, DEV.to, Hacker News Algolia)',
      'api.open-meteo.com and geocoding-api.open-meteo.com',
      'duckduckgo.com/ac/',
      'google.com/s2/favicons and icons.duckduckgo.com',
      'Publisher URLs you open or save',
      'Optional Unsplash images (off by default)',
      'api.github.com/repos/DevAnimecx/cove/releases/latest (installed extension only, cached 6 hours)',
      'A user-configured OpenAI-compatible Cove Mind endpoint (off by default, explicit requests only)'
    ]
  },
  sources: { curatedFeeds: 11, publicApis: 3, offlineArticles: 120 },
  ai: {
    defaultEnabled: false,
    name: 'Cove Mind',
    summary:
      'Optional and off by default. Ships no provider, model, or API key. Sends a request only to an OpenAI-compatible endpoint you configure (HTTPS or loopback HTTP), only when you run Summarize, Action checklist, or Questions. Source text is capped at 12,000 characters, wrapped as untrusted data, and note writes require explicit confirmation. The API key stays in memory/sessionStorage and is never written to settings or backups.'
  },
  releaseAssets: {
    chrome: `cove-chrome-mv3-v${pkg.version}.zip`,
    firefox: `cove-firefox-mv3-v${pkg.version}.zip`,
    source: `cove-github-source-v${pkg.version}.zip`
  }
};

export default FACTS;
