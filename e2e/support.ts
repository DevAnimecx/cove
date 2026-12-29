import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Offline, deterministic fixtures for the Cove browser harness.
 *
 * The real extension talks to a handful of documented public endpoints
 * (weather, curated feeds, favicons, release check). In the browser harness we
 * intercept every request at the network boundary so tests never depend on the
 * internet, never hit the Vite preview proxy's server-side fetches, and fail if
 * the app starts talking to an unknown host.
 */

export const APP_ORIGIN = 'http://127.0.0.1:4173';
export const FIXED_NOW = new Date('2026-03-20T09:41:00Z');

const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

export const TEST_STORIES = [
  {
    id: 'fixture-tide-pools',
    title: 'The quiet return of the tide pools',
    summary: 'After a decade of restoration, a small stretch of coast is breathing again.',
    highlights: [
      'Volunteers logged 4,200 hours of shoreline care.',
      'Native kelp canopy doubled in three seasons.'
    ],
    url: 'https://example.test/story/tide-pools',
    domain: 'example.test',
    publisher: 'Harbor Review',
    verified: true,
    topic: 'science',
    bannerUrl: '/wallpapers/sheltered-cove.jpg',
    publishedAt: FIXED_NOW.getTime() - 60 * 60 * 1000,
    author: 'Mira Chen',
    readingTimeMin: 4,
    communityPoints: 42
  },
  {
    id: 'fixture-calm-software',
    title: 'Designing software that asks for less attention',
    summary: 'Small tools are choosing silence over streaks, and people are noticing.',
    highlights: ['Defaults matter more than feature lists.'],
    url: 'https://example.test/story/calm-software',
    domain: 'example.test',
    publisher: 'Stillwater Journal',
    verified: true,
    topic: 'design',
    bannerUrl: '/wallpapers/emerald-cloud.jpg',
    publishedAt: FIXED_NOW.getTime() - 2 * 60 * 60 * 1000,
    author: 'Jon Bell',
    readingTimeMin: 5,
    communityPoints: 28
  },
  {
    id: 'fixture-local-first',
    title: 'Local-first is a promise you can keep',
    summary: 'Your notes should still open when the company and the network are gone.',
    highlights: ['Ownership means the data outlives the app.'],
    url: 'https://example.test/story/local-first',
    domain: 'example.test',
    publisher: 'Quiet Systems',
    verified: true,
    topic: 'tech-ai',
    bannerUrl: '/wallpapers/zen-garden.jpg',
    publishedAt: FIXED_NOW.getTime() - 3 * 60 * 60 * 1000,
    author: 'Ari Patel',
    readingTimeMin: 6,
    communityPoints: 55
  },
  {
    id: 'fixture-harbor-lights',
    title: 'A field guide to harbor lights',
    summary: 'Reading the small signals that guide boats home at dusk.',
    highlights: ['Harbor lights are a vocabulary, not decoration.'],
    url: 'https://example.test/story/harbor-lights',
    domain: 'example.test',
    publisher: 'Harbor Review',
    verified: true,
    topic: 'world',
    bannerUrl: '/wallpapers/twilight-cafe.jpg',
    publishedAt: FIXED_NOW.getTime() - 4 * 60 * 60 * 1000,
    author: 'Noor Haddad',
    readingTimeMin: 3,
    communityPoints: 19
  }
];

const TEST_ARTICLE = {
  title: 'The quiet return of the tide pools',
  publisher: 'Harbor Review',
  domain: 'example.test',
  author: 'Mira Chen',
  contentHtml: [
    '<p>At the edge of the harbor, a shallow basin of rock and seawater has quietly come back to life. Volunteers arrive at low tide with clipboards, counting anemones and checking the ropes that mark the restoration boundary.</p>',
    '<p>After a decade of patient work, the tide pools that once looked like empty concrete now hold starfish, hermit crabs and a thickening ribbon of native kelp. The people who tend them describe the work as less like engineering and more like listening.</p>',
    '<p>What changed was not one dramatic intervention but a long series of small choices: fewer footsteps in the fragile zone, cleaner runoff, and a willingness to let the shoreline recover on its own schedule.</p>'
  ].join(''),
  wordCount: 118,
  readingTimeMin: 4
};

const TEST_WEATHER = (() => {
  const pad = (n: number) => String(n).padStart(2, '0');
  const hourlyTimes: string[] = [];
  const hourlyTemps: number[] = [];
  const hourlyCodes: number[] = [];
  for (let hour = 0; hour < 24; hour += 1) {
    hourlyTimes.push(`2026-03-20T${pad(hour)}:00`);
    hourlyTemps.push(18 + Math.round(Math.sin((hour / 24) * Math.PI * 2) * 4 + 3));
    hourlyCodes.push(hour % 5 === 0 ? 2 : 1);
  }
  const days = ['2026-03-20', '2026-03-21', '2026-03-22', '2026-03-23', '2026-03-24'];
  return {
    current: {
      temperature_2m: 21,
      apparent_temperature: 21,
      relative_humidity_2m: 58,
      weather_code: 1,
      wind_speed_10m: 8
    },
    hourly: { time: hourlyTimes, temperature_2m: hourlyTemps, weather_code: hourlyCodes },
    daily: {
      time: days,
      weather_code: [1, 2, 3, 61, 1],
      temperature_2m_max: [25, 24, 23, 21, 26],
      temperature_2m_min: [18, 18, 17, 16, 19],
      uv_index_max: [6, 5, 4, 3, 6],
      sunrise: days.map((d) => `${d}T06:38`),
      sunset: days.map((d) => `${d}T18:44`)
    }
  };
})();

const EMPTY_RSS = '<?xml version="1.0"?><rss version="2.0"><channel><title>Cove Test</title></channel></rss>';

function testRss(host: string): string {
  const edition = host.includes('bbc') ? 'World Desk' : 'Harbor Wire';
  const slug = host.includes('bbc') ? 'world-desk' : 'harbor-wire';
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${edition}</title>
    <link>https://example.test/</link>
    <description>Offline fixture feed</description>
    <item>
      <title>${edition}: A slower kind of morning</title>
      <link>https://example.test/${slug}/slower-morning</link>
      <guid>cove-test-${slug}-1</guid>
      <pubDate>Fri, 20 Mar 2026 08:25:00 GMT</pubDate>
      <description>Notes on starting the day without opening every tab.</description>
    </item>
    <item>
      <title>${edition}: Why small local tools endure</title>
      <link>https://example.test/${slug}/local-tools</link>
      <guid>cove-test-${slug}-2</guid>
      <pubDate>Fri, 20 Mar 2026 07:40:00 GMT</pubDate>
      <description>Software that keeps working when the network does not.</description>
    </item>
  </channel>
</rss>`;
}

/** Hosts the real product is allowed to contact (all stubbed below). */
const KNOWN_EXTERNAL_HOSTS = new Set([
  'api.open-meteo.com',
  'api.github.com',
  'www.google.com',
  'icons.duckduckgo.com',
  'duckduckgo.com',
  'feeds.arstechnica.com',
  'feeds.bbci.co.uk'
]);

export interface NetworkLedger {
  /** Every non-local host the page attempted to contact. */
  externalHosts: Set<string>;
  /** Hosts outside Cove's documented public endpoint allowlist. */
  unexpectedHosts: Set<string>;
  /** Every runtime asset URL requested (used to prove lazy loading works). */
  requestedPaths: string[];
  /** Uncaught browser errors and console errors. */
  errors: string[];
  /** HTTP responses with status >= 400, for debugging. */
  failedResponses: string[];
}

function faviconSvg(domain: string): string {
  const clean = domain.replace(/^www\./, '');
  const letter = (clean[0] || 'C').toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><rect width="36" height="36" rx="9" fill="hsl(${hue}, 32%, 30%)"/><text x="18" y="23.5" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="hsl(${hue}, 55%, 88%)">${letter}</text></svg>`;
}

export const test = base.extend<{ network: NetworkLedger }>({
  network: [
    async ({ page }, use) => {
      const ledger: NetworkLedger = {
        externalHosts: new Set(),
        unexpectedHosts: new Set(),
        requestedPaths: [],
        errors: [],
        failedResponses: []
      };

      await page.clock.setFixedTime(FIXED_NOW);
      page.on('pageerror', (error) => ledger.errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') ledger.errors.push(`console: ${message.text()}`);
      });
      page.on('response', (response) => {
        if (response.status() >= 400) {
          ledger.failedResponses.push(`${response.status()} ${response.url()}`);
        }
      });
      page.on('request', (request) => {
        try {
          const url = new URL(request.url());
          if (url.origin === APP_ORIGIN) ledger.requestedPaths.push(url.pathname);
        } catch {
          // ignore non-URL requests
        }
      });

      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());

        if (url.origin === APP_ORIGIN) {
          if (url.pathname === '/api/discover') {
            return route.fulfill({
              json: { at: FIXED_NOW.getTime(), stories: TEST_STORIES }
            });
          }
          if (url.pathname === '/api/article') {
            return route.fulfill({ json: TEST_ARTICLE });
          }
          if (url.pathname === '/api/img') {
            return route.fulfill({ status: 200, contentType: 'image/png', body: ONE_PIXEL_PNG });
          }
          if (url.pathname === '/__cove_proxy') {
            return route.fulfill({ status: 200, contentType: 'application/rss+xml', body: EMPTY_RSS });
          }
          return route.continue();
        }

        ledger.externalHosts.add(url.hostname);
        if (!KNOWN_EXTERNAL_HOSTS.has(url.hostname)) {
          ledger.unexpectedHosts.add(url.hostname);
          return route.fulfill({ status: 404, contentType: 'text/plain', body: 'blocked' });
        }

        if (url.hostname === 'api.open-meteo.com') {
          return route.fulfill({
            json: TEST_WEATHER,
            headers: { 'access-control-allow-origin': '*' }
          });
        }
        if (url.hostname === 'api.github.com') {
          return route.fulfill({
            json: { tag_name: 'v0.1.3' },
            headers: { 'access-control-allow-origin': '*' }
          });
        }
        if (
          url.hostname === 'feeds.arstechnica.com' ||
          url.hostname === 'feeds.bbci.co.uk'
        ) {
          return route.fulfill({
            status: 200,
            contentType: 'application/rss+xml; charset=utf-8',
            headers: { 'access-control-allow-origin': '*' },
            body: testRss(url.hostname)
          });
        }
        if (url.hostname === 'duckduckgo.com' && url.pathname.startsWith('/ac')) {
          // Opt-in live autocomplete: deterministic, empty suggestion list.
          const q = url.searchParams.get('q') || '';
          return route.fulfill({
            json: [q, []],
            headers: { 'access-control-allow-origin': '*' }
          });
        }
        // Favicon services: deterministic monogram so the grid looks complete offline.
        const domain = url.searchParams.get('domain') || url.pathname.split('/').pop()?.replace(/\.ico$/i, '') || 'site';
        return route.fulfill({
          status: 200,
          contentType: 'image/svg+xml',
          body: faviconSvg(domain)
        });
      });

      await use(ledger);

      expect(
        ledger.errors,
        `browser errors during test (HTTP failures: ${ledger.failedResponses.join(', ') || 'none'})`
      ).toEqual([]);
      expect([...ledger.unexpectedHosts], 'unexpected external hosts').toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };

export interface OpenCoveOptions {
  /** Leave the first-run welcome tour open for the onboarding-specific specs. */
  keepOnboarding?: boolean;
}

/** Opens the built app on the default dashboard and waits for first paint. */
export async function openCove(page: Page, options: OpenCoveOptions = {}): Promise<void> {
  // Existing flows exercise the workspace directly; dismiss the first-run tour
  // through the same local flag the app writes when the user finishes it.
  if (!options.keepOnboarding) {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('cove:onboardingDismissed', 'true');
      } catch {
        // Storage is expected to be available in the test browser.
      }
    });
  }
  await page.goto('/');
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Quick Access' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Let the stubbed weather, discover and RSS promises settle.
  await expect(page.locator('.floating-weather-card .fw-temp:not(.loading)')).toBeVisible({ timeout: 7_500 });
  await expect(page.locator('.rss-rows a').first()).toBeVisible({ timeout: 7_500 });
}

/** Opens the side dock's Tools panel and returns its region. */
export async function openDockTools(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Tools', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Cove tools' });
  await expect(panel).toBeVisible();
  return panel;
}

/** Opens the Tools panel and returns a labelled tool item without activating it. */
export async function openDockTool(page: Page, name: string): Promise<Locator> {
  const panel = await openDockTools(page);
  const item = panel.getByRole('button', { name, exact: true });
  await expect(item).toBeVisible();
  return item;
}

/** Opens the Tools panel and activates a labelled tool item. */
export async function clickDockTool(page: Page, name: string): Promise<void> {
  const item = await openDockTool(page, name);
  await item.click();
}
