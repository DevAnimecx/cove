import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeBundle } from '../scripts/budget-lib.mjs';

const root = join(import.meta.dirname, '..');

const EXPECTED_WALLPAPERS = [
  'sheltered-cove.jpg',
  'alpine-mist.jpg',
  'emerald-cloud.jpg',
  'twilight-cafe.jpg',
  'golden-crosswalk.jpg',
  'midnight-fjord.jpg',
  'zen-garden.jpg',
  'pastel-horizon.jpg'
];

function walkFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

test('MV3 Chrome manifest, CSP, 8 local scenic wallpapers, and split code budgets', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/, 'package.json must have a semver version');

  const distManifestPath = join(root, 'dist', 'manifest.json');
  assert.ok(existsSync(distManifestPath), 'dist/manifest.json must exist');

  const manifest = JSON.parse(readFileSync(distManifestPath, 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.chrome_url_overrides.newtab, 'index.html');
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.equal(
    manifest.content_security_policy.extension_pages,
    "script-src 'self'; object-src 'self'"
  );

  // Least-privilege regression: permissions must match what the source uses.
  // `sessions` and `bookmarks` were dropped because Cove stores sessions locally
  // and imports bookmarks from a user-picked HTML file.
  assert.deepEqual(
    [...manifest.permissions].sort(),
    [
      'alarms',
      'contextMenus',
      'declarativeNetRequest',
      'declarativeNetRequestWithHostAccess',
      'storage',
      'tabGroups',
      'tabs'
    ]
  );
  const firefoxManifest = JSON.parse(readFileSync(join(root, 'manifest.firefox.json'), 'utf8'));
  assert.deepEqual(
    [...firefoxManifest.permissions].sort(),
    [...manifest.permissions].sort(),
    'Chrome and Firefox manifests should request the same permissions'
  );
  assert.deepEqual(
    firefoxManifest.host_permissions,
    manifest.host_permissions,
    'Chrome and Firefox manifests should request the same host permissions'
  );

  // Ensure zero inline scripts in dist/index.html and dist/blocked.html (required for MV3 CSP)
  for (const htmlFile of ['index.html', 'blocked.html']) {
    const html = readFileSync(join(root, 'dist', htmlFile), 'utf8');
    const scriptTags = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scriptTags.length >= 1, `${htmlFile} should include external script tag`);
    for (const match of scriptTags) {
      assert.equal(match[1].trim(), '', `${htmlFile} must not contain inline JS to satisfy MV3 CSP`);
    }
  }

  // Verify icons 16, 32, 48, 128 exist in dist/icons
  for (const sz of [16, 32, 48, 128]) {
    assert.ok(existsSync(join(root, 'dist', 'icons', `icon${sz}.png`)), `icon${sz}.png must exist`);
  }

  // Verify all 8 high-resolution local scenic wallpapers are bundled in dist/ and unpacked-chrome-mv3/
  for (const wp of EXPECTED_WALLPAPERS) {
    assert.ok(existsSync(join(root, 'dist', 'wallpapers', wp)), `dist/wallpapers/${wp} must exist`);
    assert.ok(
      existsSync(join(root, 'unpacked-chrome-mv3', 'wallpapers', wp)),
      `unpacked-chrome-mv3/wallpapers/${wp} must exist`
    );
  }

  // Verify split bundle budgets from the Vite manifest: initial new-tab path,
  // each lazy surface, background worker, and total runtime JS + CSS.
  const report = analyzeBundle(join(root, 'dist'));
  assert.ok(
    report.ok,
    `Bundle budget failed:\n${report.failures.join('\n')}`
  );
  assert.deepEqual(
    report.lazySurfaces.map((surface) => surface.name).sort(),
    [
      'CommandPalette',
      'CoveNewsModal',
      'DiscoverFeed',
      'DockToolsPanel',
      'EditModeBar',
      'FocusReviewModal',
      'LibraryModal',
      'MindModal',
      'OnboardingModal',
      'QuickCaptureModal',
      'SettingsStudio',
      'SidekickPanel',
      'SmartEngineModal',
      'SoundMixerPopover',
      'StudioGallery',
      'TabSessionsModal',
      'library',
      'mind'
    ],
    'Heavy surfaces must stay behind dynamic imports'
  );

  // Verify Chrome and Firefox zip bundles exist
  assert.ok(
    existsSync(join(root, 'releases', 'cove-chrome-mv3.zip')),
    'cove-chrome-mv3.zip must exist'
  );
  assert.ok(
    existsSync(join(root, 'releases', 'cove-firefox-mv3.zip')),
    'cove-firefox-mv3.zip must exist'
  );
});

test('Zero-Mock Audit, Precision Typography, Smart Engine v4 & Complete Full-Page Settings', () => {
  assert.ok(
    !existsSync(join(root, 'src', 'newtab', 'components', 'BrowserSimDrawer.svelte')),
    'BrowserSimDrawer.svelte must not exist'
  );
  assert.ok(
    existsSync(join(root, 'src', 'newtab', 'components', 'SettingsStudio.svelte')),
    'Full-page SettingsStudio.svelte must exist'
  );

  const studioSrc = readFileSync(
    join(root, 'src', 'newtab', 'components', 'SettingsStudio.svelte'),
    'utf8'
  );
  assert.ok(
    !studioSrc.includes('type="checkbox"'),
    'SettingsStudio.svelte must use accessible pill switches (role="switch") instead of raw checkboxes'
  );
  assert.ok(
    studioSrc.includes('role="switch"'),
    'SettingsStudio.svelte must provide accessible role="switch" controls'
  );
  assert.ok(
    studioSrc.includes('width: 100vw') && studioSrc.includes('height: 100vh'),
    'SettingsStudio.svelte must render edge-to-edge full-viewport'
  );
  assert.ok(
    studioSrc.includes('v{cove.currentVersion}'),
    'SettingsStudio.svelte must display the live extension version'
  );

  // Verify all 12 complete settings sections exist
  for (const sec of [
    "'general'",
    "'typography'",
    "'appearance'",
    "'layout'",
    "'rooms'",
    "'smart'",
    "'sound'",
    "'search'",
    "'focus'",
    "'mind'",
    "'privacy'",
    "'data'"
  ]) {
    assert.ok(studioSrc.includes(`id: ${sec}`), `Settings section ${sec} must exist`);
  }

  // Verify Global Precision Typography tokens
  const tokensCss = readFileSync(join(root, 'src', 'newtab', 'styles', 'tokens.css'), 'utf8');
  for (const pair of ['swiss', 'editorial', 'humanist', 'technical']) {
    assert.ok(
      tokensCss.includes(`data-font-pair='${pair}'`) || tokensCss.includes(`data-font-pair="${pair}"`),
      `Font pair ${pair} must be defined in tokens.css`
    );
  }
  assert.ok(
    tokensCss.includes('data-ui-scale'),
    'UI density scales must be defined in tokens.css'
  );

  // Zero-mock integrity scan
  const srcFiles = walkFiles(join(root, 'src'));
  const forbiddenTokens = [
    'createSimulatedBrowserTabs',
    'BrowserSimDrawer',
    'simulateEvolutionBurst',
    'trainSmartEngineDemo',
    'resetDemoTabs',
    'Simulate +25 Signals',
    'cached fallback'
  ];

  for (const file of srcFiles) {
    const content = readFileSync(file, 'utf8');
    for (const token of forbiddenTokens) {
      assert.ok(!content.includes(token), `Forbidden mock artifact "${token}" found in ${file}`);
    }
  }

  // Verify Smart Engine v4 + Whisper Mode + Focus Sound Engine
  const defaultsSrc = readFileSync(join(root, 'src', 'lib', 'defaults.ts'), 'utf8');
  assert.ok(defaultsSrc.includes('streakDays: 0'), 'Focus streak must start honestly at 0');
  assert.ok(defaultsSrc.includes("autonomyMode: 'autonomous'"), 'Smart Engine adaptive mode must be the default');
  assert.ok(defaultsSrc.includes('whisperMode: true'), 'Smart Engine Whisper Mode must be enabled by default');

  const smartSrc = readFileSync(join(root, 'src', 'lib', 'smart-engine.ts'), 'utf8');
  assert.ok(smartSrc.includes('version: 4'), 'Smart Engine v4 schema must be active');
  assert.ok(smartSrc.includes('biTransitionMatrix'), '2nd-order Markov chains must be active');
  assert.ok(smartSrc.includes('applyAutonomousDecay'), '14-day recency half-life decay must be active');
  assert.ok(smartSrc.includes('inferAutonomousContext'), 'Work/Personal boundary learning must exist');
  assert.ok(smartSrc.includes('getAutonomousCircadianSceneIndex'), 'Circadian 4K scene harmony must exist');

  const audioSrc = readFileSync(join(root, 'src', 'lib', 'audio.ts'), 'utf8');
  assert.ok(audioSrc.includes('NEURAL_MODES'), 'Focus Sound modes must exist');
  assert.ok(audioSrc.includes('sampleSpectrum'), 'Real-time AnalyserNode spectrum sampling must exist');

  // Verify Dark Mode Default + Standalone Full-Page Discover + Multi-Tier IndexedDB News Cache
  assert.ok(defaultsSrc.includes("theme: 'dark'"), 'New Tab must boot into Dark Mode by default');
  assert.ok(defaultsSrc.includes("preset: 'cobalt'"), 'Midnight Cobalt preset must be active by default');
  const indexHtmlSrc = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(
    indexHtmlSrc.includes('data-theme="dark"'),
    'index.html must pre-set data-theme="dark" for zero-flash Dark Mode boot'
  );

  const appSrc = readFileSync(join(root, 'src', 'newtab', 'App.svelte'), 'utf8');
  assert.equal(
    (appSrc.match(/<DiscoverFeed\s*\/>/g) || []).length,
    1,
    'DiscoverFeed must render exclusively as its own dedicated workspace section'
  );
  assert.ok(
    !appSrc.includes("cove.settings.layoutMode !== 'discover'"),
    'Persistent SideDock and TopBar must remain mounted when switching to the Discover side-navigation section'
  );
  const discoverFeedSrc = readFileSync(
    join(root, 'src', 'newtab', 'components', 'DiscoverFeed.svelte'),
    'utf8'
  );
  assert.ok(
    discoverFeedSrc.includes('disc-sidenav'),
    'DiscoverFeed must provide a dedicated Channel & Cache side-navigation rail'
  );

  assert.ok(
    existsSync(join(root, 'src', 'lib', 'news-cache.ts')),
    'IndexedDB news-cache.ts must exist'
  );
  const cacheSrc = readFileSync(join(root, 'src', 'lib', 'news-cache.ts'), 'utf8');
  assert.ok(cacheSrc.includes('loadCachedDiscoverFeed'), 'Feed IndexedDB cache loader must exist');
  assert.ok(cacheSrc.includes('saveCachedFullArticle'), 'Full-article IndexedDB LRU cache must exist');
  assert.ok(cacheSrc.includes('clearAllNewsCache'), 'Cache purge helper must exist');

  // Verify Cove Discover + On-Device Auto-Learning Recommender + Clean Cove News Reader
  const discoverSrc = readFileSync(join(root, 'src', 'lib', 'discover.ts'), 'utf8');
  assert.ok(discoverSrc.includes('rankStoriesForUser'), 'Auto-learning Discover recommender must exist');
  assert.ok(discoverSrc.includes('fetchFullCoveNewsArticle'), 'Clean Cove News full-article extractor must exist');
  assert.ok(
    existsSync(join(root, 'src', 'newtab', 'components', 'DiscoverFeed.svelte')),
    'DiscoverFeed.svelte must exist'
  );
  assert.ok(
    existsSync(join(root, 'src', 'newtab', 'components', 'CoveNewsModal.svelte')),
    'CoveNewsModal.svelte must exist'
  );
});

test('Cove Everywhere PWA companion builds separately and never leaks into extension archives', () => {
  const everywhereRoot = join(root, 'dist-everywhere');
  for (const rel of [
    'index.html',
    'everywhere.webmanifest',
    'sw.js',
    'icons/icon192.png',
    'icons/icon512.png'
  ]) {
    assert.ok(existsSync(join(everywhereRoot, rel)), `dist-everywhere/${rel} must exist`);
  }

  // Extension dist stays PWA-free.
  for (const rel of ['sw.js', 'everywhere.webmanifest', 'icons/icon192.png', 'icons/icon512.png']) {
    assert.ok(!existsSync(join(root, 'dist', rel)), `extension dist must not include ${rel}`);
  }

  const webManifest = JSON.parse(
    readFileSync(join(everywhereRoot, 'everywhere.webmanifest'), 'utf8')
  );
  assert.equal(webManifest.display, 'standalone');
  assert.equal(webManifest.start_url, '/');
  assert.equal(webManifest.scope, '/');
  assert.deepEqual(
    webManifest.icons.map((icon) => icon.sizes).sort(),
    ['192x192', '512x512']
  );

  const indexHtml = readFileSync(join(everywhereRoot, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('rel="manifest" href="/everywhere.webmanifest"'));
  assert.ok(!/https?:\/\//i.test(indexHtml), 'Everywhere shell must not reference remote URLs');
  const scripts = [...indexHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const match of scripts) {
    assert.equal(match[1].trim(), '', 'Everywhere index.html must not use inline scripts');
  }

  const sw = readFileSync(join(everywhereRoot, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE_NAME = "cove-everywhere-[a-f0-9]{8,}"/);
  assert.ok(sw.includes('self.skipWaiting()') && sw.includes('self.clients.claim()'));
  assert.ok(sw.includes('url.origin !== self.location.origin'));
  assert.ok(sw.includes("caches.match('/index.html', { ignoreVary: true })"));
  assert.ok(sw.includes('caches.match(request, { ignoreVary: true })'));
  const precacheMatch = sw.match(/const PRECACHE_URLS = (\[[^\]]*\]);/);
  assert.ok(precacheMatch, 'sw.js must declare PRECACHE_URLS');
  const precache = JSON.parse(precacheMatch[1]);
  assert.ok(precache.includes('/index.html'));
  assert.ok(precache.includes('/everywhere.webmanifest'));
  assert.ok(precache.includes('/icons/icon192.png'));
  assert.ok(precache.includes('/icons/icon512.png'));
  assert.ok(precache.some((url) => /^\/assets\/.+\.js$/.test(url)));
  assert.ok(precache.some((url) => /^\/assets\/.+\.css$/.test(url)));
  assert.ok(precache.some((url) => /^\/fonts\/.+\.woff2$/.test(url)));
  for (const url of precache) {
    assert.ok(url.startsWith('/') && !url.startsWith('//'), `precache URL must be root-relative: ${url}`);
    assert.ok(
      existsSync(join(everywhereRoot, url.replace(/^\//, ''))),
      `precached file must exist: ${url}`
    );
  }

  // Everywhere reuses the shared validators, migrations, storage keys, and
  // CoveFullExport format rather than inventing a second data model.
  const everywhereLib = readFileSync(join(root, 'src', 'lib', 'everywhere.ts'), 'utf8');
  for (const token of [
    "from './validation.ts'",
    "from './migrations.ts'",
    'BACKUP_SCHEMA_VERSION',
    'parseEverywhereImport',
    'buildEverywhereExport',
    'CoveFullExport'
  ]) {
    assert.ok(everywhereLib.includes(token), `everywhere.ts must reuse ${token}`);
  }
  const everywhereStore = readFileSync(
    join(root, 'src', 'everywhere', 'store.svelte.ts'),
    'utf8'
  );
  for (const token of ['storageGet', 'storageSet', 'idbGetReadLater', 'idbSaveAllReadLater', 'parseEverywhereImport']) {
    assert.ok(everywhereStore.includes(token), `Everywhere store must reuse ${token}`);
  }
  const reader = readFileSync(
    join(root, 'src', 'everywhere', 'components', 'ReadLaterReader.svelte'),
    'utf8'
  );
  assert.ok(reader.includes('SafeHtml'), 'Everywhere reader must render cached HTML through SafeHtml');

  // Budget analysis includes the Everywhere entry cap and total runtime.
  const report = analyzeBundle(join(root, 'dist'), join(root, 'dist-everywhere'));
  assert.ok(report.ok, `Bundle budget failed:\n${report.failures.join('\n')}`);
  assert.ok(report.everywhereEntryKb > 0 && report.everywhereEntryKb <= 45);
  assert.ok(report.everywhereTotalKb >= report.everywhereEntryKb);
});
