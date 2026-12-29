import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const expectedVersion = pkg.version;
const failures = [];
const checks = [];

function check(label, condition, detail = '') {
  checks.push({ label, ok: Boolean(condition), detail });
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

const distManifest = join(root, 'dist', 'manifest.json');
check('dist/manifest.json exists', existsSync(distManifest));
if (existsSync(distManifest)) {
  const manifest = readJson(distManifest);
  check('manifest_version is 3', manifest.manifest_version === 3);
  check('version matches package.json', manifest.version === expectedVersion, `${manifest.version} !== ${expectedVersion}`);
  check('newtab override is index.html', manifest.chrome_url_overrides?.newtab === 'index.html');
  check('background service worker is background.js', manifest.background?.service_worker === 'background.js');
  check(
    'MV3 CSP is strict',
    manifest.content_security_policy?.extension_pages === "script-src 'self'; object-src 'self'"
  );
}

for (const size of [16, 32, 48, 128]) {
  check(`icon${size}.png is bundled`, existsSync(join(root, 'dist', 'icons', `icon${size}.png`)));
}

// Everywhere PWA files must never leak into the extension bundle.
for (const rel of ['sw.js', 'everywhere.webmanifest', 'icons/icon192.png', 'icons/icon512.png']) {
  check(`extension dist excludes PWA file ${rel}`, !existsSync(join(root, 'dist', rel)));
}

// Cove Everywhere companion (separate dist-everywhere/ output, root-hosted).
const everywhereRoot = join(root, 'dist-everywhere');
const everywhereIndex = join(everywhereRoot, 'index.html');
check('dist-everywhere/index.html exists', existsSync(everywhereIndex));
if (existsSync(everywhereIndex)) {
  const html = readFileSync(everywhereIndex, 'utf8');
  const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].some(
    (match) => match[1].trim().length > 0
  );
  check('Everywhere index.html has no inline scripts', !inline);
  check('Everywhere index.html links the web manifest', html.includes('rel="manifest" href="/everywhere.webmanifest"'));
  check('Everywhere index.html loads bundled module JS', /<script type="module"[^>]+src="\/assets\/[^"]+\.js"/.test(html));
  check('Everywhere index.html loads bundled CSS', /<link rel="stylesheet"[^>]+href="\/assets\/[^"]+\.css"/.test(html));
}

const everywhereManifestPath = join(everywhereRoot, 'everywhere.webmanifest');
check('Everywhere web manifest exists', existsSync(everywhereManifestPath));
if (existsSync(everywhereManifestPath)) {
  const webManifest = readJson(everywhereManifestPath);
  check('Everywhere manifest display is standalone', webManifest.display === 'standalone');
  check('Everywhere manifest start_url is /', webManifest.start_url === '/');
  check('Everywhere manifest scope is /', webManifest.scope === '/');
  const icons = Array.isArray(webManifest.icons) ? webManifest.icons : [];
  for (const size of [192, 512]) {
    const icon = icons.find((entry) => entry.sizes === `${size}x${size}`);
    check(`Everywhere manifest lists ${size}x${size} icon`, Boolean(icon));
    if (icon) {
      check(`Everywhere manifest icon ${size} is PNG`, icon.type === 'image/png');
      check(
        `Everywhere manifest icon ${size} file exists`,
        existsSync(join(everywhereRoot, String(icon.src || '').replace(/^\//, '')))
      );
    }
    const iconPath = join(everywhereRoot, 'icons', `icon${size}.png`);
    check(`Everywhere icon${size}.png is bundled`, existsSync(iconPath));
    if (existsSync(iconPath)) {
      const bytes = readFileSync(iconPath);
      check(
        `Everywhere icon${size}.png is a PNG`,
        bytes.length > 8 &&
          bytes[0] === 0x89 &&
          bytes[1] === 0x50 &&
          bytes[2] === 0x4e &&
          bytes[3] === 0x47
      );
    }
  }
}

const swPath = join(everywhereRoot, 'sw.js');
check('Everywhere service worker sw.js exists', existsSync(swPath));
if (existsSync(swPath)) {
  const sw = readFileSync(swPath, 'utf8');
  check('sw.js uses a versioned cove-everywhere cache', /const CACHE_NAME = "cove-everywhere-[a-f0-9]{8,}"/.test(sw));
  check('sw.js skips waiting and claims clients', sw.includes('self.skipWaiting()') && sw.includes('self.clients.claim()'));
  check(
    'sw.js handles install, activate, and fetch',
    sw.includes("addEventListener('install'") &&
      sw.includes("addEventListener('activate'") &&
      sw.includes("addEventListener('fetch'")
  );
  check('sw.js leaves cross-origin requests alone', sw.includes('url.origin !== self.location.origin'));
  check('sw.js falls back to the cached shell for navigations', sw.includes("caches.match('/index.html', { ignoreVary: true })"));
  check(
    'sw.js uses cache-first for same-origin GET even with Vary: Origin',
    sw.includes(
      'event.respondWith(\n    caches.match(request, { ignoreVary: true }).then((cached) => cached || fetch(request))\n  )'
    )
  );
  const precacheMatch = sw.match(/const PRECACHE_URLS = (\[[^\]]*\]);/);
  check('sw.js declares a precache list', Boolean(precacheMatch));
  if (precacheMatch) {
    let precache = [];
    try {
      precache = JSON.parse(precacheMatch[1]);
    } catch {
      precache = [];
    }
    check('sw.js precaches /index.html', precache.includes('/index.html'));
    check('sw.js precaches the web manifest', precache.includes('/everywhere.webmanifest'));
    check(
      'sw.js precaches icons, bundled JS, CSS, and fonts',
      ['/icons/icon192.png', '/icons/icon512.png'].every((url) => precache.includes(url)) &&
        precache.some((url) => /^\/assets\/.+\.js$/.test(url)) &&
        precache.some((url) => /^\/assets\/.+\.css$/.test(url)) &&
        precache.some((url) => /^\/fonts\/.+\.woff2$/.test(url))
    );
    check(
      'sw.js precache stays same-origin and root-relative',
      precache.length > 0 && precache.every((url) => typeof url === 'string' && url.startsWith('/') && !url.startsWith('//'))
    );
    check(
      'every sw.js precache entry exists in dist-everywhere',
      precache.every((url) => existsSync(join(everywhereRoot, url.replace(/^\//, ''))))
    );
    check('sw.js does not cache itself', !precache.includes('/sw.js'));
  }
}

for (const name of [
  'sheltered-cove.jpg',
  'alpine-mist.jpg',
  'emerald-cloud.jpg',
  'twilight-cafe.jpg',
  'golden-crosswalk.jpg',
  'midnight-fjord.jpg',
  'zen-garden.jpg',
  'pastel-horizon.jpg'
]) {
  check(`wallpaper ${name} is bundled`, existsSync(join(root, 'dist', 'wallpapers', name)));
}

for (const htmlFile of ['index.html', 'blocked.html']) {
  const path = join(root, 'dist', htmlFile);
  check(`${htmlFile} exists`, existsSync(path));
  if (existsSync(path)) {
    const html = readFileSync(path, 'utf8');
    const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].some(
      (match) => match[1].trim().length > 0
    );
    check(`${htmlFile} has no inline scripts`, !inline);
  }
}

for (const name of [
  'cove-chrome-mv3.zip',
  `cove-chrome-mv3-v${expectedVersion}.zip`,
  'cove-firefox-mv3.zip',
  `cove-firefox-mv3-v${expectedVersion}.zip`,
  'cove-github-source.zip',
  `cove-github-source-v${expectedVersion}.zip`
]) {
  check(`release artifact ${name} exists`, existsSync(join(root, 'releases', name)));
}

// Extension archives stay PWA-free; the source archive keeps the Everywhere source.
for (const name of [
  'cove-chrome-mv3.zip',
  `cove-chrome-mv3-v${expectedVersion}.zip`,
  'cove-firefox-mv3.zip',
  `cove-firefox-mv3-v${expectedVersion}.zip`
]) {
  const artifact = join(root, 'releases', name);
  if (!existsSync(artifact)) continue;
  const bytes = readFileSync(artifact);
  for (const marker of ['everywhere.webmanifest', 'icon192.png', 'icon512.png', 'sw.js']) {
    check(`${name} excludes PWA file ${marker}`, !bytes.includes(marker));
  }
}

const sourceArtifact = join(root, 'releases', `cove-github-source-v${expectedVersion}.zip`);
if (existsSync(sourceArtifact)) {
  const bytes = readFileSync(sourceArtifact);
  for (const marker of ['everywhere/index.html', 'everywhere/public/everywhere.webmanifest', 'src/everywhere/App.svelte', 'vite.everywhere.config.ts']) {
    check(`source zip includes ${marker}`, bytes.includes(marker));
  }
}

const sumsPath = join(root, 'releases', 'SHA256SUMS.txt');
if (existsSync(sumsPath)) {
  const lines = readFileSync(sumsPath, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    const [digest, filename] = line.trim().split(/\s+/);
    const artifact = join(root, 'releases', filename);
    check(`checksum entry for ${filename}`, existsSync(artifact));
    if (existsSync(artifact)) {
      const actual = createHash('sha256').update(readFileSync(artifact)).digest('hex');
      check(`sha256 matches for ${filename}`, actual === digest, 'digest mismatch');
    }
  }
}

const manifestPath = join(root, 'releases', 'release-manifest.json');
if (existsSync(manifestPath)) {
  const release = readJson(manifestPath);
  check('release manifest version matches', release.version === expectedVersion);
  check('release manifest is Apache-2.0', release.license === 'Apache-2.0');
  check('release manifest declares Chrome/Firefox/source artifacts', Object.keys(release.artifacts ?? {}).length === 3);
}

const passed = checks.filter((entry) => entry.ok).length;
console.log(`\nCove release verification: ${passed}/${checks.length} checks passed`);
for (const entry of checks.filter((item) => !item.ok)) {
  console.error(`  ✖ ${entry.label}${entry.detail ? ` — ${entry.detail}` : ''}`);
}

if (failures.length > 0) {
  console.error(`\n✖ ${failures.length} verification failure(s). Run \`npm run build\` and retry.`);
  process.exit(1);
}

console.log('✓ Release manifest, CSP, icons, wallpapers, Everywhere PWA, artifacts, and checksums are consistent.\n');
