import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Cove Everywhere companion E2E.
 *
 * Uses the base Playwright test (not ./support) because that fixture's network
 * guard pins traffic to the extension preview origin at :4173. These tests run
 * against the separate dist-everywhere preview server at :4174 and assert the
 * PWA shell, service worker caching, offline behavior, local-only workflows,
 * backup continuity, and axe accessibility.
 */

const EVERYWHERE_ORIGIN = 'http://127.0.0.1:4174';
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

const ARTICLE_HTML = [
  '<h2>Low tide</h2>',
  '<script>window.__coveXss = true</script>',
  '<p>Volunteers logged <strong>4,200</strong> hours along the harbor wall while the native kelp canopy doubled in three seasons.</p>',
  '<p>Second paragraph about tide pools recovering on their own schedule.</p>'
].join('');

function extensionBackup() {
  return {
    exportedAt: '2026-04-01T10:00:00.000Z',
    app: 'Cove',
    version: 8,
    settings: {
      version: 10,
      theme: 'light',
      reader: { fontMode: 'sans', fontScale: 'lg', paperTone: 'paper' }
    },
    notes: [
      {
        id: 'n1',
        title: 'Harbor checklist',
        content: '- [ ] Check the tide chart',
        pinned: false,
        updatedAt: 1_760_000_000_000
      },
      { id: 'n-bad', title: '   ', content: 'dropped', pinned: false, updatedAt: 1_760_000_000_000 }
    ],
    captures: [
      { id: 'c1', kind: 'task', text: 'Pack notebook', createdAt: 1_760_000_000_000 },
      {
        id: 'c-bad',
        kind: 'link',
        text: 'bad',
        url: 'javascript:alert(1)',
        createdAt: 1_760_000_000_000
      }
    ],
    sessions: [
      {
        id: 's1',
        name: 'Morning reading',
        createdAt: 1_760_000_000_000,
        context: 'personal',
        tabs: [{ url: 'https://harbor.test/story/tide-pools', title: 'Tide pools' }]
      }
    ],
    readLater: [
      {
        id: 'r1',
        url: 'https://harbor.test/story/tide-pools',
        title: 'The quiet return of the tide pools',
        domain: 'harbor.test',
        readingTimeMin: 4,
        addedAt: 1_760_000_500_000,
        read: false,
        tags: ['  Coast ', 'COAST', 'Night'],
        contentHtml: ARTICLE_HTML
      },
      {
        id: 'r2',
        url: 'https://harbor.test/story/harbor-notes',
        title: 'Harbor field notes',
        domain: 'harbor.test',
        description: 'A short field note about reading harbor lights.',
        addedAt: 1_760_000_000_000,
        read: false
      }
    ],
    quickLinkGroups: [],
    quickLinks: [],
    rssFeeds: [{ id: 'f1', title: 'Harbor Review', url: 'https://harbor.test/feed.xml' }],
    countdowns: [{ id: 'd1', label: 'Low tide', targetDate: '2026-06-01' }]
  };
}

function nav(page: Page, label: string) {
  return page.locator('.ev-nav-btn').filter({ hasText: label });
}

async function expectAccessible(page: Page, surface: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.map((node) => node.target.join(' '))
  }));
  expect(summary, `axe violations on ${surface}`).toEqual([]);
}

test('PWA shell: manifest, icons, and generated service worker precache everything', async ({
  page
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.goto(`${EVERYWHERE_ORIGIN}/`);
  await expect(page.getByRole('heading', { name: 'Cove Everywhere' })).toBeVisible();
  await expect(nav(page, 'Read Later')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.ev-ondevice')).toHaveText(/On this device · no account/);

  // Web app manifest resolves, is standalone, and points to real 192/512 PNGs.
  const manifestInfo = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const href = link?.href ?? '';
    const response = await fetch(href);
    const manifest = await response.json();
    return { href, ok: response.ok, manifest };
  });
  expect(manifestInfo.ok).toBe(true);
  expect(manifestInfo.manifest.display).toBe('standalone');
  expect(manifestInfo.manifest.start_url).toBe('/');
  expect(manifestInfo.manifest.scope).toBe('/');
  expect(manifestInfo.manifest.theme_color).toBe('#0b1220');

  const icons = await page.evaluate(async (manifestHref: string) => {
    const manifest = await (await fetch(manifestHref)).json();
    const results: { sizes: string; ok: boolean; type: string | null; width: number; height: number }[] = [];
    for (const icon of manifest.icons as { src: string; sizes: string }[]) {
      const url = new URL(icon.src, manifestHref).href;
      const response = await fetch(url);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const view = new DataView(bytes.buffer);
      results.push({
        sizes: icon.sizes,
        ok: response.ok,
        type: response.headers.get('content-type'),
        width: view.getUint32(16),
        height: view.getUint32(20)
      });
    }
    return results;
  }, manifestInfo.href);
  expect(icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', ok: true, width: 192, height: 192 }),
      expect.objectContaining({ sizes: '512x512', ok: true, width: 512, height: 512 })
    ])
  );
  for (const icon of icons) expect(icon.type).toContain('image/png');

  // Service worker registers at root scope and precaches the full app shell.
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const swInfo = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const cacheKeys = await caches.keys();
    const cacheName = cacheKeys.find((key) => key.startsWith('cove-everywhere-')) ?? '';
    let urls: string[] = [];
    if (cacheName) {
      const cache = await caches.open(cacheName);
      urls = (await cache.keys()).map((request) => new URL(request.url).pathname);
    }
    return {
      scope: registration.scope,
      scriptURL: registration.active?.scriptURL ?? '',
      cacheKeys,
      cacheName,
      urls
    };
  });
  expect(swInfo.scope).toBe(`${EVERYWHERE_ORIGIN}/`);
  expect(swInfo.scriptURL).toBe(`${EVERYWHERE_ORIGIN}/sw.js`);
  expect(swInfo.cacheName).toMatch(/^cove-everywhere-[a-f0-9]+$/);
  expect(swInfo.urls).toContain('/index.html');
  expect(swInfo.urls).toContain('/everywhere.webmanifest');
  expect(swInfo.urls).toContain('/icons/icon192.png');
  expect(swInfo.urls).toContain('/icons/icon512.png');
  expect(swInfo.urls.some((url) => /^\/assets\/.+\.js$/.test(url))).toBe(true);
  expect(swInfo.urls.some((url) => /^\/assets\/.+\.css$/.test(url))).toBe(true);
  expect(swInfo.urls.some((url) => /^\/fonts\/.+\.woff2$/.test(url))).toBe(true);
  expect(swInfo.urls).not.toContain('/sw.js');

  // The bundled fonts are served locally, never from a font CDN.
  const fontFaces = await page.evaluate(() =>
    [...document.fonts].map((face) => face.family.replace(/['"]/g, ''))
  );
  expect(fontFaces).toEqual(expect.arrayContaining(['Inter', 'Instrument Serif', 'JetBrains Mono']));

  const external = requests.filter(
    (url) => /^https?:\/\//i.test(url) && !url.startsWith(EVERYWHERE_ORIGIN)
  );
  expect(external).toEqual([]);
});

test('offline reload is served from the precached shell and local work persists', async ({
  page,
  context
}) => {
  await page.goto(`${EVERYWHERE_ORIGIN}/`);
  await expect(page.locator('.ev-brand-title')).toBeVisible();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const precacheCount = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const key = (await caches.keys()).find((name) => name.startsWith('cove-everywhere-'));
    if (!key) return 0;
    return (await (await caches.open(key)).keys()).length;
  });
  expect(precacheCount).toBeGreaterThanOrEqual(9);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Cove Everywhere' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await nav(page, 'Quick Capture').click();
  await page.getByLabel('Capture something').fill('task: Offline check');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.locator('.ev-cap-row')).toContainText('Offline check');

  await nav(page, 'Notes').click();
  await page.getByRole('button', { name: 'New note', exact: true }).click();
  await page.getByLabel('Note title').fill('Offline note');
  await page.getByLabel('Note content').fill('Written with the network off.');
  await expect(page.locator('.ev-note-row')).toContainText('Offline note');

  // A second offline reload still serves the app and both local items.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Cove Everywhere' })).toBeVisible();
  await nav(page, 'Notes').click();
  await expect(page.locator('.ev-note-row')).toContainText('Offline note');
  await nav(page, 'Quick Capture').click();
  await expect(page.locator('.ev-cap-row')).toContainText('Offline check');

  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('.ev-brand-title')).toBeVisible();
});

test('quick capture, notes, and read later work locally with zero external requests', async ({
  page
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (/^https?:\/\//i.test(request.url())) requests.push(request.url());
  });

  await page.goto(`${EVERYWHERE_ORIGIN}/`);
  await expect(page.locator('.ev-brand-title')).toBeVisible();

  // Quick Capture parses prefixes, detects bare links, validates, and moves items.
  await nav(page, 'Quick Capture').click();
  const input = page.getByLabel('Capture something');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a task, note, or http(s) link.');

  await input.fill('task: Review tide notes');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await input.fill('note: A passing thought');
  await input.press('Enter');
  await input.fill('example.com/tide-chart');
  await input.press('Enter');
  await expect(page.locator('.ev-cap-row')).toHaveCount(3);
  await expect(page.locator('.ev-cap-row').first()).toContainText('https://example.com/tide-chart');

  // Explicit Link kind requires a valid http(s) URL.
  await page
    .getByRole('group', { name: 'Capture kind' })
    .getByRole('button', { name: 'Link', exact: true })
    .click();
  await input.fill('not a link');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a valid http(s) link.');
  await input.fill('Harbor story https://example.test/harbor');
  await input.press('Enter');
  await expect(page.locator('.ev-cap-row')).toHaveCount(4);

  // Complete a task, then clear completed tasks.
  await page.getByRole('checkbox', { name: 'Mark task done: Review tide notes' }).check();
  await expect(page.locator('.ev-cap-row.done')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear 1 done' }).click();
  await expect(page.locator('.ev-cap-row')).toHaveCount(3);

  // Convert the note capture into a note.
  await page
    .locator('.ev-cap-row', { hasText: 'A passing thought' })
    .getByRole('button', { name: 'To note' })
    .click();
  await expect(page.locator('.ev-cap-row')).toHaveCount(2);
  await expect(page.locator('.ev-toast')).toHaveText('Moved to Notes.');

  // Send the link capture to Read Later.
  await page
    .locator('.ev-cap-row', { hasText: 'Harbor story' })
    .getByRole('button', { name: 'Read Later', exact: true })
    .click();
  await expect(page.locator('.ev-cap-row')).toHaveCount(1);
  await expect(page.locator('.ev-toast')).toHaveText('Saved to Read Later.');
  await expect(nav(page, 'Read Later')).toContainText('1');

  // Delete the remaining bare-host link capture, leaving an empty inbox.
  await page.getByRole('button', { name: 'Delete capture: https://example.com/tide-chart' }).click();
  await expect(page.locator('.ev-cap-row')).toHaveCount(0);
  await expect(page.locator('.ev-empty-title')).toHaveText('Inbox zero');

  // Notes: edit, pin, create, delete, search.
  await nav(page, 'Notes').click();
  await expect(page.locator('.ev-note-row')).toHaveCount(1);
  await expect(page.getByLabel('Note title')).toHaveValue('A passing thought');
  await expect(page.getByLabel('Note content')).toHaveValue('A passing thought');
  await page.getByLabel('Note title').fill('Passing thought');
  await page.getByLabel('Note content').fill('Line one\nLine two');
  await expect(page.locator('.ev-note-row')).toContainText('Passing thought');
  await page.getByRole('button', { name: 'Pin', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unpin', exact: true })).toBeVisible();
  await expect(page.locator('.ev-note-row')).toContainText('Pinned');

  await page.getByRole('button', { name: 'New note', exact: true }).click();
  await expect(page.locator('.ev-note-row')).toHaveCount(2);
  await page.getByLabel('Note title').fill('Second note');
  await page.getByLabel('Note content').fill('Another line');
  await page.getByRole('button', { name: 'Pin', exact: true }).click();
  await expect(page.locator('.ev-note-row').first()).toContainText('Second note');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm delete' }).click();
  await expect(page.locator('.ev-note-row')).toHaveCount(1);
  await expect(page.locator('.ev-toast')).toHaveText('Note deleted.');

  await page.getByLabel('Search notes').fill('Passing');
  await expect(page.locator('.ev-note-row')).toHaveCount(1);
  await page.getByLabel('Search notes').fill('no-such-note');
  await expect(page.locator('.ev-note-row')).toHaveCount(0);
  await expect(page.locator('.ev-empty-inline')).toHaveText('No notes match that search.');
  await page.getByLabel('Search notes').fill('');

  // Reload: notes and Read Later survive via localStorage + IndexedDB.
  await page.reload();
  await expect(page.locator('.ev-brand-title')).toBeVisible();
  await expect(nav(page, 'Quick Capture')).not.toContainText('1');
  await nav(page, 'Notes').click();
  await expect(page.locator('.ev-note-row')).toHaveCount(1);
  await expect(page.locator('.ev-note-row')).toContainText('Passing thought');
  await expect(page.getByLabel('Note title')).toHaveValue('Passing thought');
  await expect(page.getByLabel('Note content')).toHaveValue('Line one\nLine two');
  await expect(page.locator('.ev-note-row')).toContainText('Pinned');

  await nav(page, 'Read Later').click();
  await expect(page.locator('.ev-rl-row')).toHaveCount(1);
  await expect(page.locator('.ev-rl-row')).toContainText('Harbor story');
  await expect(page.locator('.ev-reader-title')).toHaveText('Harbor story');
  await expect(page.locator('.ev-reader-summary')).toContainText('No offline copy was stored');

  const external = requests.filter((url) => !url.startsWith(EVERYWHERE_ORIGIN));
  expect(external).toEqual([]);
});

test('continuity import/export, sanitization, reader tools, and erase', async ({ page }) => {
  await page.goto(`${EVERYWHERE_ORIGIN}/`);
  await expect(page.locator('.ev-brand-title')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await nav(page, 'Continuity').click();
  const input = page.locator('#ev-import-input');

  // Invalid backups are rejected before anything is replaced.
  await input.setInputFiles({
    name: 'not-cove.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"Other"}')
  });
  await expect(page.locator('.ev-error')).toHaveText(
    'Invalid Cove backup file. Expected a Cove JSON export with settings.'
  );
  await expect(page.locator('.ev-confirm')).toHaveCount(0);
  await input.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{not json')
  });
  await expect(page.locator('.ev-error')).toHaveText('Could not parse JSON backup.');

  // A valid extension backup is previewed first, cancellable, then confirmed.
  await input.setInputFiles({
    name: 'cove-extension-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(extensionBackup()))
  });
  const confirm = page.locator('.ev-confirm');
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText('cove-extension-backup.json');
  await expect(confirm).toContainText('2 read-later items, 1 notes, 1 captures, and 1 tab sessions');
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirm).toHaveCount(0);
  await expect(page.locator('.ev-stat-num').nth(0)).toHaveText('0');

  await input.setInputFiles({
    name: 'cove-extension-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(extensionBackup()))
  });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Replace local data' }).click();
  await expect(page.locator('.ev-success')).toHaveText(
    'Imported 2 read-later items, 1 notes, 1 captures, and 1 tab sessions.'
  );
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.ev-stat-num').nth(0)).toHaveText('2');
  await expect(page.locator('.ev-stat-num').nth(1)).toHaveText('1');
  await expect(page.locator('.ev-stat-num').nth(2)).toHaveText('1');

  // Imported settings migrate to v11 and never carry an API key.
  const storedSettings = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('cove:settings') || 'null')
  );
  expect(storedSettings.version).toBe(11);
  expect(storedSettings.theme).toBe('light');
  expect(storedSettings.reader).toEqual({ fontMode: 'sans', fontScale: 'lg', paperTone: 'paper' });
  expect(storedSettings.focus.soundMix.brown).toBe(0);
  expect(storedSettings.mind.apiKey).toBeUndefined();
  const localStorageDump = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  expect(localStorageDump).not.toMatch(/apiKey|bearer|authorization/i);

  // Export downloads a CoveFullExport JSON with sanitized collections.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export Cove backup' }).click()
  ]);
  expect(download.suggestedFilename()).toMatch(/^cove-everywhere-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const exportPath = await download.path();
  expect(exportPath).toBeTruthy();
  const exported = JSON.parse(readFileSync(exportPath as string, 'utf8'));
  expect(exported.app).toBe('Cove');
  expect(exported.version).toBe(8);
  expect(exported.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(exported.settings.version).toBe(11);
  expect(exported.settings.theme).toBe('light');
  expect(exported.settings.reader).toEqual({
    fontMode: 'sans',
    fontScale: 'lg',
    paperTone: 'paper'
  });
  expect(exported.notes).toHaveLength(1);
  expect(exported.notes[0].title).toBe('Harbor checklist');
  expect(exported.captures).toEqual([
    { id: 'c1', kind: 'task', text: 'Pack notebook', createdAt: 1_760_000_000_000 }
  ]);
  expect(exported.sessions).toHaveLength(1);
  expect(exported.readLater).toHaveLength(2);
  const tideItem = exported.readLater.find((item: { id: string }) => item.id === 'r1');
  expect(tideItem.tags).toEqual(['coast', 'night']);
  expect(exported.rssFeeds).toHaveLength(1);
  expect(exported.countdowns).toHaveLength(1);
  expect(JSON.stringify(exported)).not.toMatch(/apiKey|authorization|bearer/i);

  // Read Later list, untrusted HTML rendering, tags, typography, and filters.
  await nav(page, 'Read Later').click();
  await expect(page.locator('.ev-rl-row')).toHaveCount(2);
  await expect(page.locator('.ev-count-chip')).toHaveText('2 saved · 2 unread');
  const reader = page.locator('article.ev-reader');
  await expect(reader.locator('.ev-reader-title')).toHaveText('The quiet return of the tide pools');
  await expect(reader.locator('.ev-badge-row .ev-pill').first()).toHaveText('Unread');
  await expect(reader.locator('.ev-pill-offline')).toHaveText('Offline copy');
  await expect(reader.locator('.ev-reader-body')).toContainText('Volunteers logged');
  await expect(reader.locator('.ev-reader-body strong')).toHaveText('4,200');
  await expect(reader.locator('.ev-reader-body script')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__coveXss)).toBeUndefined();

  const surface = reader.locator('.ev-reader-surface');
  await expect(surface).toHaveClass(/tone-paper/);
  await expect(surface).toHaveClass(/font-sans/);
  await expect(surface).toHaveClass(/size-lg/);
  const typeBar = reader.getByRole('group', { name: 'Reader typography' });
  await expect(typeBar.getByRole('button', { name: 'Sans', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await typeBar.getByRole('button', { name: 'Serif', exact: true }).click();
  await typeBar.getByRole('button', { name: 'Medium', exact: true }).click();
  await typeBar.getByRole('button', { name: 'Glass', exact: true }).click();
  await expect(surface).toHaveClass(/tone-glass/);
  await expect(surface).toHaveClass(/font-serif/);
  await expect(surface).toHaveClass(/size-md/);
  const readerSettings = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('cove:settings') || 'null').reader
  );
  expect(readerSettings).toEqual({ fontMode: 'serif', fontScale: 'md', paperTone: 'glass' });

  await reader.getByLabel('Add tag').fill('Weekend');
  await reader.getByRole('button', { name: 'Add tag', exact: true }).click();
  await expect(reader.locator('.ev-tag')).toHaveCount(3);
  await expect(page.locator('.ev-chip-row .ev-chip')).toContainText([
    'All tags',
    '#coast',
    '#night',
    '#weekend'
  ]);
  await reader.getByRole('button', { name: 'Remove tag weekend' }).click();
  await expect(reader.locator('.ev-tag')).toHaveCount(2);
  await reader.getByLabel('Personal note').fill('Reread at low tide');

  // Search and tag filters update the list and swap the reader.
  await page.getByLabel('Search saved reading').fill('field notes');
  await expect(page.locator('.ev-list-count')).toHaveText('Showing 1 of 2');
  await expect(reader.locator('.ev-reader-title')).toHaveText('Harbor field notes');
  await expect(page.locator('.ev-reader-summary')).toContainText(
    'A short field note about reading harbor lights.'
  );
  await expect(reader.locator('.ev-pill-offline')).toHaveCount(0);
  await page.getByLabel('Search saved reading').fill('');
  const tagFilter = page.getByRole('group', { name: 'Filter by tag' });
  await tagFilter.getByRole('button', { name: '#coast' }).click();
  await expect(page.locator('.ev-list-count')).toHaveText('Showing 1 of 2');
  await tagFilter.getByRole('button', { name: '#coast' }).click();
  await expect(page.locator('.ev-list-count')).toHaveText('Showing 2 of 2');

  // Unread filter, mark read/unread, and article HTML export.
  await reader.getByRole('button', { name: 'Mark as read' }).click();
  await expect(reader.getByRole('button', { name: 'Mark unread' })).toBeVisible();
  await expect(reader.locator('.ev-badge-row .ev-pill').first()).toHaveText('Read');
  await page.getByRole('button', { name: 'Unread only' }).click();
  await expect(page.locator('.ev-list-count')).toHaveText('Showing 1 of 2');
  await expect(reader.locator('.ev-reader-title')).toHaveText('Harbor field notes');
  await page.getByRole('button', { name: 'Unread only' }).click();
  await expect(page.locator('.ev-list-count')).toHaveText('Showing 2 of 2');
  await expect(reader.locator('.ev-reader-title')).toHaveText('The quiet return of the tide pools');

  const [articleDownload] = await Promise.all([
    page.waitForEvent('download'),
    reader.getByRole('button', { name: 'Export HTML' }).click()
  ]);
  expect(articleDownload.suggestedFilename()).toMatch(/^cove-article-the-quiet-return.*\.html$/);
  const articlePath = await articleDownload.path();
  const articleHtml = readFileSync(articlePath as string, 'utf8');
  expect(articleHtml).toContain('<!doctype html>');
  expect(articleHtml).toContain('The quiet return of the tide pools');
  expect(articleHtml).toContain('Volunteers logged');
  expect(articleHtml).not.toContain('<script');
  expect(articleHtml).not.toContain('__coveXss');

  // Two-step remove on the selected row.
  await page.locator('.ev-rl-row', { hasText: 'Harbor field notes' }).click();
  await expect(reader.locator('.ev-reader-title')).toHaveText('Harbor field notes');
  await reader.getByRole('button', { name: 'Remove', exact: true }).click();
  await reader.getByRole('button', { name: 'Confirm remove' }).click();
  await expect(page.locator('.ev-rl-row')).toHaveCount(1);
  await expect(page.locator('.ev-count-chip')).toHaveText('1 saved · 0 unread');

  // Reload: imported theme, reader state, typography, note, and read flag persist.
  await page.reload();
  await expect(page.locator('.ev-brand-title')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(nav(page, 'Notes')).toContainText('1');
  await expect(nav(page, 'Quick Capture')).toContainText('1');
  await nav(page, 'Read Later').click();
  await expect(page.locator('.ev-rl-row')).toHaveCount(1);
  const readerAfter = page.locator('article.ev-reader');
  await expect(readerAfter.locator('.ev-reader-title')).toHaveText('The quiet return of the tide pools');
  await expect(readerAfter.locator('.ev-badge-row .ev-pill').first()).toHaveText('Read');
  await expect(readerAfter.getByLabel('Personal note')).toHaveValue('Reread at low tide');
  await expect(readerAfter.locator('.ev-reader-surface')).toHaveClass(/tone-glass/);
  await expect(readerAfter.locator('.ev-reader-surface')).toHaveClass(/font-serif/);
  await expect(readerAfter.locator('.ev-reader-surface')).toHaveClass(/size-md/);
  await expect(readerAfter.locator('.ev-tag')).toHaveCount(2);
  await expect(readerAfter.locator('.ev-tag')).toContainText(['coast', 'night']);

  // Erase local data: confirmation required, then storage/IDB are cleared.
  await nav(page, 'Continuity').click();
  await page.getByRole('button', { name: 'Erase local data' }).click();
  await page.getByRole('button', { name: 'Confirm erase' }).click();
  await expect(page.locator('.ev-stat-num').nth(0)).toHaveText('0');
  await expect(page.locator('.ev-toast')).toHaveText('Erased local Everywhere data.');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const remainingKeys = await page.evaluate(() =>
    Object.keys(localStorage).filter((key) => key.startsWith('cove:'))
  );
  expect(remainingKeys).toEqual([]);
  const idbCount = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const request = indexedDB.open('cove_local_db', 1);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('read_later', 'readonly');
          const count = tx.objectStore('read_later').count();
          count.onsuccess = () => resolve(count.result);
          count.onerror = () => resolve(-1);
        };
        request.onerror = () => resolve(-1);
      })
  );
  expect(idbCount).toBe(0);

  await page.reload();
  await expect(page.locator('.ev-empty-title')).toHaveText('Nothing saved yet');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('every Everywhere surface passes axe in empty, populated, and light states', async ({
  page
}) => {
  test.setTimeout(90_000);
  await page.goto(`${EVERYWHERE_ORIGIN}/`);
  await expect(page.locator('.ev-brand-title')).toBeVisible();
  await expectAccessible(page, 'everywhere: empty read later');

  await nav(page, 'Quick Capture').click();
  await expectAccessible(page, 'everywhere: empty quick capture');

  await nav(page, 'Notes').click();
  await expectAccessible(page, 'everywhere: empty notes');

  await nav(page, 'Continuity').click();
  await expectAccessible(page, 'everywhere: empty continuity');

  // Seed local content through Quick Capture and Notes.
  await nav(page, 'Quick Capture').click();
  await page.getByLabel('Capture something').fill('task: Check the tide chart');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await page
    .getByRole('group', { name: 'Capture kind' })
    .getByRole('button', { name: 'Link', exact: true })
    .click();
  await page.getByLabel('Capture something').fill('Harbor story https://example.test/harbor');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.locator('.ev-cap-row')).toHaveCount(2);
  await expectAccessible(page, 'everywhere: populated quick capture');

  await nav(page, 'Notes').click();
  await page.getByRole('button', { name: 'New note', exact: true }).click();
  await page.getByLabel('Note title').fill('Harbor checklist');
  await page.getByLabel('Note content').fill('- [ ] Check the tide chart');
  await page.getByRole('button', { name: 'Pin', exact: true }).click();
  await expectAccessible(page, 'everywhere: populated notes');

  // Import a backup and scan the confirm state, then the light populated app.
  await nav(page, 'Continuity').click();
  await page.locator('#ev-import-input').setInputFiles({
    name: 'cove-extension-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(extensionBackup()))
  });
  await expect(page.locator('.ev-confirm')).toBeVisible();
  await expectAccessible(page, 'everywhere: import confirmation');
  await page.locator('.ev-confirm').getByRole('button', { name: 'Replace local data' }).click();
  await expect(page.locator('.ev-success')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expectAccessible(page, 'everywhere: light continuity with import summary');

  await nav(page, 'Read Later').click();
  await expect(page.locator('.ev-rl-row')).toHaveCount(2);
  await expectAccessible(page, 'everywhere: light read later with reader');

  await page.getByRole('button', { name: 'Unread only' }).click();
  await expect(page.locator('.ev-rl-row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Unread only' }).click();
  await nav(page, 'Notes').click();
  await expectAccessible(page, 'everywhere: light populated notes');
  await nav(page, 'Quick Capture').click();
  await expectAccessible(page, 'everywhere: light populated quick capture');

  // Reader typography states on paper/night tones in light theme.
  await nav(page, 'Read Later').click();
  const reader = page.locator('article.ev-reader');
  await reader.getByRole('button', { name: 'Paper', exact: true }).click();
  await expectAccessible(page, 'everywhere: reader paper tone');
  await reader.getByRole('button', { name: 'Night', exact: true }).click();
  await expectAccessible(page, 'everywhere: reader night tone');
});
