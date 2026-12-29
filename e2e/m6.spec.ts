import { readFile } from 'node:fs/promises';
import type { Locator, Page } from '@playwright/test';
import { test, expect, openCove, FIXED_NOW, clickDockTool } from './support';

interface StoredFocusSession {
  id: string;
  completedAt: number;
  minutes: number;
  intention: string;
  neuralMode?: string;
  note?: string;
}

interface StoredNote {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
}

interface StoredReadLater {
  id: string;
  url: string;
  title: string;
  tags?: string[];
  read?: boolean;
}

interface StoredSettings {
  version: number;
  layoutMode: string;
  onboardingDismissed: boolean;
  discoverOptIn: boolean;
  readLaterFetchMetadataOptIn: boolean;
  focus: {
    workMinutes: number;
    intention: string;
    totalFocusMinutes: number;
    history: StoredFocusSession[];
    soundMix: Record<string, number>;
  };
  mind: { enabled: boolean; endpoint: string; model: string };
}

const NOW = FIXED_NOW.getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

async function readSettings(page: Page): Promise<StoredSettings> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cove:settings') || '{}'));
}

async function readNotes(page: Page): Promise<StoredNote[]> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cove:notes') || '[]'));
}

async function readReadLaterIdb(page: Page): Promise<StoredReadLater[]> {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('cove_local_db', 1);
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('read_later')) {
            resolve([]);
            return;
          }
          const tx = db.transaction('read_later', 'readonly');
          const getAll = tx.objectStore('read_later').getAll();
          getAll.onsuccess = () => resolve(getAll.result || []);
          getAll.onerror = () => resolve([]);
        };
      })
  );
}

async function reloadCove(page: Page): Promise<void> {
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('.floating-weather-card .fw-temp:not(.loading)')).toBeVisible({
    timeout: 7_500
  });
  await page.evaluate(() => document.fonts.ready);
}

async function openPaletteItem(page: Page, query: string, title: string | RegExp): Promise<void> {
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Command Palette' });
  await expect(palette).toBeVisible();
  const input = palette.locator('input').first();
  await input.fill(query);
  await expect(palette.locator('.palette-item').filter({ hasText: title })).toBeVisible();
  await input.press('Enter');
}

async function openSettingsSection(page: Page, label: string): Promise<Locator> {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await settings
    .locator('.nav-item')
    .filter({ has: page.locator('.nav-title', { hasText: new RegExp(`^${label}$`) }) })
    .click();
  return settings;
}

/* --------------------------------------------------------------------------
 * Focus Review
 * ------------------------------------------------------------------------ */

test('focus review summarizes the last seven days, saves reflections, repeats and deletes', async ({
  page
}) => {
  const history: StoredFocusSession[] = [
    {
      id: 'm6-today',
      completedAt: NOW - HOUR,
      minutes: 25,
      intention: 'Deep Work',
      neuralMode: 'deep_focus'
    },
    {
      id: 'm6-yesterday',
      completedAt: NOW - 25 * HOUR,
      minutes: 50,
      intention: 'Deep Work',
      neuralMode: 'creative_flow'
    },
    {
      id: 'm6-archive',
      completedAt: NOW - 10 * DAY,
      minutes: 30,
      intention: 'Archive review'
    }
  ];

  await page.addInitScript((seed) => {
    if (localStorage.getItem('cove:m6-focus-seeded')) return;
    localStorage.setItem('cove:settings', JSON.stringify(seed));
    localStorage.setItem('cove:m6-focus-seeded', '1');
  }, { version: 11, focus: { history, totalFocusMinutes: 105 } });

  await openCove(page);

  // Reach the review from the Focus stage.
  await page.keyboard.press('3');
  await expect(page.getByRole('main', { name: 'Focus Sanctuary' })).toBeVisible();
  await page.getByRole('button', { name: 'Review week' }).click();

  const dialog = page.getByRole('dialog', { name: 'Focus Review' });
  await expect(dialog).toBeVisible();

  const stats = dialog.locator('.week-stats .stat');
  await expect(stats).toHaveCount(4);
  await expect(stats.nth(0)).toContainText('2');
  await expect(stats.nth(0)).toContainText('sessions');
  await expect(stats.nth(1)).toContainText('75m');
  await expect(stats.nth(2)).toContainText('2/7');
  await expect(stats.nth(3)).toContainText('38m');
  await expect(dialog.locator('.week-bars .bar-col')).toHaveCount(7);
  await expect(dialog.locator('.intentions li').filter({ hasText: 'Deep Work' })).toContainText(
    '2× · 75m'
  );

  const cards = dialog.locator('.session-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText('25 min');
  await expect(cards.first().locator('.mode-pill')).toHaveText('deep focus');
  await expect(cards.nth(1)).toContainText('50 min');

  // The out-of-range archive session stays in history but is excluded from the week card.
  const firstCard = cards.first();
  await firstCard.locator('textarea').fill('Kept the phone in the other room.');
  const saveReflection = firstCard.getByRole('button', { name: 'Save reflection' });
  await expect(saveReflection).toBeVisible();
  await saveReflection.click();
  await expect(page.locator('.cove-toast')).toContainText('Saved reflection to local Focus history.');
  await expect(firstCard.getByRole('button', { name: 'Save reflection' })).toHaveCount(0);
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return stored.focus.history.find((session) => session.id === 'm6-today')?.note;
    })
    .toBe('Kept the phone in the other room.');

  // Close and reopen from the command palette: the reflection persists.
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toHaveCount(0);
  await openPaletteItem(page, 'Open Focus Review', 'Open Focus Review');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.session-card textarea').first()).toHaveValue(
    'Kept the phone in the other room.'
  );

  // Delete the 50-minute session with explicit confirmation.
  const olderCard = dialog.locator('.session-card').filter({ hasText: '50 min' });
  await expect(olderCard).toHaveCount(1);
  await olderCard.getByRole('button', { name: /Delete focus session from/ }).click();
  await olderCard.getByRole('button', { name: 'Confirm delete' }).click();
  await expect(page.locator('.cove-toast')).toContainText('Removed focus session from local history.');
  await expect(dialog.locator('.session-card')).toHaveCount(1);
  await expect(stats.nth(0)).toContainText('1');
  await expect(stats.nth(1)).toContainText('25m');
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return {
        historyIds: stored.focus.history.map((session) => session.id),
        total: stored.focus.totalFocusMinutes
      };
    })
    .toEqual({ historyIds: ['m6-today', 'm6-archive'], total: 55 });

  // Repeat starts a fresh focus sprint with the same intention and length.
  await dialog.locator('.session-card').first().getByRole('button', { name: 'Repeat' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('main', { name: 'Focus Sanctuary' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause Session' })).toBeVisible();
  await expect(page.locator('.monumental-timer')).toHaveText(/^2[45]:[0-5]\d$/);
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return [stored.layoutMode, stored.focus.intention, stored.focus.workMinutes];
    })
    .toEqual(['focus', 'Deep Work', 25]);
});

/* --------------------------------------------------------------------------
 * Library
 * ------------------------------------------------------------------------ */

test('library searches, tags, filters, exports, prints, saves cached articles and removes locally', async ({
  page
}) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    if (localStorage.getItem('cove:m6-library-seeded')) return;
    localStorage.setItem(
      'cove:settings',
      JSON.stringify({
        version: 11,
        discoverOptIn: false,
        readLaterFetchMetadataOptIn: false
      })
    );
    localStorage.setItem('cove:m6-library-seeded', '1');
  });
  await openCove(page);

  const readLater = [
    {
      id: 'rl-tide',
      url: 'https://example.test/story/tide-pools',
      title: 'The quiet return of the tide pools',
      domain: 'example.test',
      siteName: 'Harbor Review',
      description: 'After a decade of restoration, a small stretch of coast is breathing again.',
      contentHtml:
        '<p>At the edge of the harbor, a shallow basin of rock and seawater has quietly come back to life. Volunteers arrive at low tide with clipboards.</p><script>window.__pwned = true;</script><p onclick="alert(1)">After a decade of patient work, the tide pools hold starfish and native kelp.</p>',
      readingTimeMin: 4,
      addedAt: NOW,
      read: false
    },
    {
      id: 'rl-calm',
      url: 'https://example.test/story/calm-software',
      title: 'Designing software that asks for less attention',
      domain: 'example.test',
      description: 'Small tools are choosing silence over streaks.',
      addedAt: NOW - DAY,
      read: true
    }
  ];
  const cachedArticle = {
    urlKey: 'https://example.test/story/harbor-lights',
    cachedAt: NOW,
    article: {
      title: 'A field guide to harbor lights',
      publisher: 'Harbor Review',
      domain: 'example.test',
      author: 'Noor Haddad',
      sourceUrl: 'https://example.test/story/harbor-lights',
      contentHtml:
        '<p>Reading the small signals that guide boats home at dusk. Harbor lights are a vocabulary, not decoration, and every mariner learns to read the rhythm of the shore.</p>',
      wordCount: 25,
      readingTimeMin: 3
    }
  };

  // Both IndexedDB stores are created during app hydration; seed them, then reload.
  await page.evaluate(
    async ({ readLaterItems, cached }) => {
      const withDb = (name: string, version: number, work: (db: IDBDatabase) => Promise<void>) =>
        new Promise<void>((resolve, reject) => {
          const req = indexedDB.open(name, version);
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const db = req.result;
            work(db).then(
              () => {
                db.close();
                resolve();
              },
              (error) => {
                db.close();
                reject(error);
              }
            );
          };
        });
      await withDb(
        'cove_local_db',
        1,
        (db) =>
          new Promise<void>((resolve, reject) => {
            const tx = db.transaction('read_later', 'readwrite');
            const store = tx.objectStore('read_later');
            store.clear();
            for (const item of readLaterItems) store.put(item);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          })
      );
      await withDb(
        'cove_news_cache_v1',
        1,
        (db) =>
          new Promise<void>((resolve, reject) => {
            const tx = db.transaction('article_cache', 'readwrite');
            const store = tx.objectStore('article_cache');
            store.clear();
            store.put(cached);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          })
      );
    },
    { readLaterItems: readLater, cached: cachedArticle }
  );
  await reloadCove(page);

  // Open from the dock and wait for the cached article scan to finish.
  await clickDockTool(page, 'Library');
  const dialog = page.getByRole('dialog', { name: 'Library' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.result-count')).toHaveText('3 of 3 · 2 offline');

  const cardFor = (title: string) => dialog.locator('.lib-card').filter({ hasText: title });
  const tide = cardFor('The quiet return of the tide pools');
  const calm = cardFor('Designing software that asks for less attention');
  const harbor = cardFor('A field guide to harbor lights');

  await expect(tide).toHaveCount(1);
  await expect(tide.locator('.source-pill')).toHaveText('Read Later');
  await expect(tide.locator('.offline-pill')).toHaveText('Offline copy');
  await expect(tide.locator('.lib-meta')).toContainText('Unread');
  await expect(calm.locator('.lib-meta')).toContainText('Read');
  await expect(harbor.locator('.source-pill')).toHaveText('Cached article');
  await expect(harbor.locator('.cache-hint')).toContainText('Cached from Cove News');
  await expect(harbor.locator('.tag-form')).toHaveCount(0);

  // Full-text search covers cached article body text; clearing restores the list.
  const search = dialog.getByLabel('Search Library');
  await search.fill('signals');
  await expect(dialog.locator('.result-count')).toHaveText('1 of 3 · 2 offline');
  await expect(dialog.locator('.lib-card')).toHaveCount(1);
  await expect(harbor).toBeVisible();
  await expect(harbor.locator('.lib-snippet')).toContainText('guide boats home at dusk');
  await dialog.getByRole('button', { name: 'Clear search' }).click();
  await expect(dialog.locator('.result-count')).toHaveText('3 of 3 · 2 offline');

  // Tags are normalized, removable, persisted, and drive the filter chips.
  const tagInput = tide.getByLabel('Add tag to The quiet return of the tide pools');
  await tagInput.fill('Coast Notes');
  await tide.getByRole('button', { name: 'Tag', exact: true }).click();
  await expect(tide.locator('.tag-pill').filter({ hasText: '#coast notes' })).toBeVisible();
  await tagInput.fill('temp');
  await tagInput.press('Enter');
  await expect(tide.locator('.tag-pill').filter({ hasText: '#temp' })).toBeVisible();
  await tide
    .getByRole('button', { name: 'Remove tag temp from The quiet return of the tide pools' })
    .click();
  await expect(tide.locator('.tag-pill').filter({ hasText: '#temp' })).toHaveCount(0);
  await expect
    .poll(async () => (await readReadLaterIdb(page)).find((item) => item.id === 'rl-tide')?.tags)
    .toEqual(['coast notes']);

  await dialog.locator('.tag-chip').filter({ hasText: '#coast notes' }).click();
  await expect(dialog.locator('.result-count')).toHaveText('1 of 3 · 2 offline');
  await expect(dialog.locator('.lib-card')).toHaveCount(1);
  await expect(tide).toBeVisible();
  await dialog.locator('.tag-chip').filter({ hasText: 'All' }).click();
  await expect(dialog.locator('.result-count')).toHaveText('3 of 3 · 2 offline');

  // Unread filter hides the already-read item.
  const unreadOnly = dialog.getByRole('checkbox', { name: 'Unread only' });
  await unreadOnly.check();
  await expect(dialog.locator('.result-count')).toHaveText('2 of 3 · 2 offline');
  await expect(calm).toHaveCount(0);
  await unreadOnly.uncheck();
  await expect(calm).toBeVisible();

  // Mark read / unread toggles persist in IndexedDB.
  await tide.getByRole('button', { name: 'Mark read' }).click();
  await expect(tide.locator('.lib-meta')).toContainText('Read');
  await expect
    .poll(async () => (await readReadLaterIdb(page)).find((item) => item.id === 'rl-tide')?.read)
    .toBe(true);
  await tide.getByRole('button', { name: 'Mark unread' }).click();
  await expect(tide.locator('.lib-meta')).toContainText('Unread');

  // Export downloads a sanitized standalone HTML file.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    tide.getByRole('button', { name: 'Export' }).click()
  ]);
  expect(download.suggestedFilename()).toBe('cove-the-quiet-return-of-the-tide-pools.html');
  const exported = await readFile(await download.path(), 'utf8');
  expect(exported).toContain('<h1>The quiet return of the tide pools</h1>');
  expect(exported).toContain('shallow basin of rock and seawater');
  expect(exported).not.toContain('<script');
  expect(exported).not.toContain('onclick');

  // Print hands a clean document to the browser without closing the dialog.
  await tide.getByRole('button', { name: 'Print The quiet return of the tide pools' }).click();
  await expect(dialog).toBeVisible();

  // Saving a cached article merges it into the Read Later queue at the same URL.
  await harbor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.cove-toast')).toContainText('Saved to Read Later');
  await expect(harbor.locator('.source-pill')).toHaveText('Read Later');
  await expect(harbor.locator('.cache-hint')).toHaveCount(0);
  await expect(harbor.locator('.tag-form')).toBeVisible();
  await expect
    .poll(async () =>
      (await readReadLaterIdb(page)).some(
        (item) =>
          item.url === 'https://example.test/story/harbor-lights' &&
          item.title === 'A field guide to harbor lights'
      )
    )
    .toBe(true);
  await expect(dialog.locator('.result-count')).toHaveText('3 of 3 · 2 offline');

  // Removing an item requires confirmation.
  await calm
    .getByRole('button', {
      name: 'Remove Designing software that asks for less attention from Read Later'
    })
    .click();
  await expect(calm.getByRole('button', { name: 'Confirm remove' })).toBeVisible();
  await calm.getByRole('button', { name: 'Cancel' }).click();
  await expect(calm.getByRole('button', { name: 'Confirm remove' })).toHaveCount(0);
  await calm
    .getByRole('button', {
      name: 'Remove Designing software that asks for less attention from Read Later'
    })
    .click();
  await calm.getByRole('button', { name: 'Confirm remove' }).click();
  await expect(page.locator('.cove-toast')).toContainText('Removed from Read Later queue.');
  await expect(dialog.locator('.result-count')).toHaveText('2 of 2 · 2 offline');
  await expect(calm).toHaveCount(0);

  // Closing, reloading and reopening from the palette keeps every change.
  await dialog.getByRole('button', { name: 'Close Library' }).click();
  await expect(dialog).toHaveCount(0);
  await reloadCove(page);
  await openPaletteItem(page, 'Open Library', 'Open Library');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.result-count')).toHaveText('2 of 2 · 2 offline');
  await expect(cardFor('Designing software that asks for less attention')).toHaveCount(0);
  const restoredTide = cardFor('The quiet return of the tide pools');
  await expect(restoredTide.locator('.tag-pill').filter({ hasText: '#coast notes' })).toBeVisible();
  await expect(restoredTide.locator('.lib-meta')).toContainText('Unread');
  const savedHarbor = cardFor('A field guide to harbor lights');
  await expect(savedHarbor.locator('.source-pill')).toHaveText('Read Later');

  // Opening a Read Later card hands off to the offline Cove News reader.
  await restoredTide.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  const reader = page.getByRole('dialog', { name: /Cove News/ });
  await expect(reader).toBeVisible();
  await expect(page.locator('.cn-article')).toContainText('shallow basin of rock and seawater');
  await page.keyboard.press('Escape');
  await expect(reader).toHaveCount(0);
});

/* --------------------------------------------------------------------------
 * Cove Mind
 * ------------------------------------------------------------------------ */

test('cove mind stays off until configured, wraps sources as untrusted, and confirms note writes', async ({
  page
}) => {
  test.setTimeout(90_000);
  const secret = 'sk-test-secret-123';
  const endpoint = 'http://127.0.0.1:4173/api/mind/chat';
  const model = 'cove-test-model';
  const requests: {
    authorization?: string;
    contentType?: string;
    body: {
      model?: string;
      messages?: { role: string; content: string }[];
      temperature?: number;
      stream?: boolean;
    };
  }[] = [];

  await page.route('**/api/mind/**', async (route) => {
    const request = route.request();
    const headers = request.headers();
    requests.push({
      authorization: headers.authorization,
      contentType: headers['content-type'],
      body: request.postDataJSON()
    });
    const content =
      requests.length === 1
        ? 'Harbor lights mark channels, shallows, and safe approach routes at dusk.'
        : '1. Check the tide tables\n2. Pack the field notebook';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] })
    });
  });

  await openCove(page);

  // Off by default: the palette opens the setup card, not a request form.
  await openPaletteItem(page, 'Open Cove Mind', 'Open Cove Mind (optional AI)');
  const dialog = page.getByRole('dialog', { name: 'Cove Mind' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.setup-card')).toContainText('Connect a provider you choose');
  await expect(dialog.getByRole('button', { name: 'Ask Cove Mind · Summarize' })).toHaveCount(0);
  await expect(dialog.locator('.modal-foot')).toContainText('Sent 0 requests this session');

  // Hand off to the Settings -> Cove Mind section.
  await dialog.getByRole('button', { name: 'Open Cove Mind settings' }).click();
  await expect(dialog).toHaveCount(0);
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.locator('.nav-item.active .nav-title')).toHaveText('Cove Mind');
  await expect(settings.locator('.card-subhead .pill')).toHaveText('Off / not configured');

  // Enable and validate the endpoint and model.
  const enableSwitch = settings.getByRole('switch', { name: 'Enable Cove Mind' });
  await expect(enableSwitch).toHaveAttribute('aria-checked', 'false');
  await enableSwitch.click();
  await expect(enableSwitch).toHaveAttribute('aria-checked', 'true');

  const endpointInput = settings.getByLabel('Cove Mind endpoint URL');
  await endpointInput.fill('http://example.com/v1/chat/completions');
  await endpointInput.press('Tab');
  await expect(settings.getByRole('alert')).toContainText('not allowed');

  await endpointInput.fill(endpoint);
  await endpointInput.press('Tab');
  await expect(settings.getByRole('alert')).toHaveCount(0);

  const modelInput = settings.getByLabel('Cove Mind model name');
  await modelInput.fill(model);
  await modelInput.press('Tab');
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return [stored.mind.enabled, stored.mind.endpoint, stored.mind.model];
    })
    .toEqual([true, endpoint, model]);
  await expect(settings.locator('.card-subhead .pill')).toHaveText('Ready');

  // The key lives only in memory + sessionStorage, never in settings.
  const keyInput = settings.getByLabel('Provider API key for this session');
  await keyInput.fill(secret);
  await expect(settings.getByRole('button', { name: 'Clear key' })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('cove:mind-key'))).toBe(secret);
  const localDump = await page.evaluate(() =>
    Object.entries(localStorage)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n')
  );
  expect(localDump).not.toContain(secret);
  await settings.getByRole('button', { name: 'Clear key' }).click();
  expect(await page.evaluate(() => sessionStorage.getItem('cove:mind-key'))).toBeNull();
  await expect(keyInput).toHaveValue('');
  await keyInput.fill(secret);
  expect(await page.evaluate(() => sessionStorage.getItem('cove:mind-key'))).toBe(secret);

  // Open the configured dialog from Settings.
  await settings.getByRole('button', { name: 'Open Cove Mind' }).click();
  await expect(settings).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.configured-row')).toContainText('Enabled');
  await expect(dialog.locator('.configured-row')).toContainText(model);
  await expect(dialog.locator('.configured-row')).toContainText('127.0.0.1:4173');

  // Paste source text explicitly (a default local note also exists).
  const sourceGroup = dialog.getByRole('group', { name: 'Source type' });
  await expect(sourceGroup.getByRole('button', { name: 'Current article' })).toBeDisabled();
  await expect(sourceGroup.getByRole('button', { name: /Saved article/ })).toBeDisabled();
  await sourceGroup.getByRole('button', { name: 'Paste text' }).click();
  await dialog.getByLabel('Title (optional)').fill('Harbor field notes');
  await dialog
    .getByLabel('Text to send')
    .fill('Harbor lights are a vocabulary, not decoration.\nEvery mariner reads the rhythm of the shore.');
  await expect(dialog.locator('.source-preview')).toContainText('characters selected');

  // First explicit request: summarize with the Bearer key.
  const askSummarize = dialog.getByRole('button', { name: 'Ask Cove Mind · Summarize' });
  await expect(askSummarize).toBeEnabled();
  await askSummarize.click();
  await expect(dialog.locator('.result-card')).toBeVisible();

  expect(requests).toHaveLength(1);
  expect(requests[0].authorization).toBe(`Bearer ${secret}`);
  expect(requests[0].contentType).toContain('application/json');
  expect(requests[0].body.model).toBe(model);
  expect(requests[0].body.temperature).toBe(0.2);
  expect(requests[0].body.stream).toBe(false);
  expect(requests[0].body.messages).toHaveLength(2);
  const [systemMessage, userMessage] = requests[0].body.messages!;
  expect(systemMessage.role).toBe('system');
  expect(systemMessage.content).toContain('untrusted data');
  expect(systemMessage.content).toContain('Task: Summarize the provided source');
  expect(systemMessage.content).toContain('Do not claim to have taken actions');
  expect(userMessage.role).toBe('user');
  expect(userMessage.content).toContain('Title: Harbor field notes');
  expect(userMessage.content).toContain('<<<SOURCE');
  expect(userMessage.content).toContain('Harbor lights are a vocabulary, not decoration.');
  expect(userMessage.content).toContain('SOURCE>>>');
  expect(userMessage.content.indexOf('<<<SOURCE')).toBeLessThan(
    userMessage.content.indexOf('SOURCE>>>')
  );

  const result = dialog.getByRole('region', { name: 'Cove Mind reply' });
  await expect(result).toContainText('Summary');
  await expect(result).toContainText('Harbor lights mark channels, shallows, and safe approach routes at dusk.');
  await expect(result.locator('.result-head')).toContainText('from 127.0.0.1:4173');
  await expect(result).toContainText('Nothing has been added to your notes yet.');
  await expect(dialog.locator('.modal-foot')).toContainText('Sent 1 request this session');

  // Writing to Notes always asks for confirmation first.
  await result.getByRole('button', { name: 'Add as new note' }).click();
  const confirmBox = dialog.getByRole('group', { name: 'Confirm note write' });
  await expect(confirmBox).toContainText('Mind: Harbor field notes');
  expect(await page.evaluate(() => localStorage.getItem('cove:notes') || '')).not.toContain(
    'Mind: Harbor field notes'
  );
  await confirmBox.getByRole('button', { name: 'Confirm write' }).click();
  await expect(page.locator('.cove-toast')).toContainText(
    'Cove Mind reply saved as a new local note.'
  );
  await expect(confirmBox).toHaveCount(0);
  await expect
    .poll(async () => {
      const notes = await readNotes(page);
      return {
        matches: notes.filter((note) => note.title === 'Mind: Harbor field notes'),
        existing: notes.filter((note) => note.id === 'note-today').length
      };
    })
    .toEqual({
      matches: [
        expect.objectContaining({
          title: 'Mind: Harbor field notes',
          content: 'Harbor lights mark channels, shallows, and safe approach routes at dusk.'
        })
      ],
      existing: 1
    });

  // Second request: an action checklist appended only after a second confirmation.
  await dialog
    .getByRole('group', { name: 'Cove Mind task' })
    .getByRole('button', { name: /Action checklist/ })
    .click();
  const askChecklist = dialog.getByRole('button', { name: 'Ask Cove Mind · Action checklist' });
  await askChecklist.click();
  const checklistResult = dialog.getByRole('region', { name: 'Cove Mind reply' });
  await expect(checklistResult).toContainText('Action checklist');
  await expect(checklistResult).toContainText('Check the tide tables');
  await expect(dialog.locator('.modal-foot')).toContainText('Sent 2 requests this session');
  expect(requests).toHaveLength(2);
  expect(requests[1].body.messages![0].content).toContain('Task: Extract 3 to 7 concrete action items');

  const targetSelect = checklistResult.getByLabel('Note to append to');
  await expect(targetSelect.locator('option', { hasText: 'Mind: Harbor field notes' })).toHaveCount(1);
  await targetSelect.selectOption({ label: 'Mind: Harbor field notes' });
  await checklistResult.getByRole('button', { name: 'Append to note' }).click();
  const appendConfirm = dialog.getByRole('group', { name: 'Confirm note write' });
  await expect(appendConfirm).toContainText('Append the reply above to your existing local note?');
  await appendConfirm.getByRole('button', { name: 'Confirm write' }).click();
  await expect(page.locator('.cove-toast')).toContainText(
    'Cove Mind reply appended to your local note.'
  );
  await expect
    .poll(async () => {
      const notes = await readNotes(page);
      return notes.find((note) => note.title === 'Mind: Harbor field notes')?.content;
    })
    .toBe(
      'Harbor lights mark channels, shallows, and safe approach routes at dusk.\n\n- [ ] Check the tide tables\n- [ ] Pack the field notebook'
    );

  // Closing the dialog leaves the key in sessionStorage only.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // Exported backups contain the configured model and confirmed notes, never the API key.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const settingsAgain = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settingsAgain).toBeVisible();
  await settingsAgain
    .locator('.nav-item')
    .filter({ has: page.locator('.nav-title', { hasText: /^Backup & Updates$/ }) })
    .click();
  await expect(
    settingsAgain.getByRole('heading', { level: 1, name: 'Backup & Updates' })
  ).toBeVisible();
  const [backupDownload] = await Promise.all([
    page.waitForEvent('download'),
    settingsAgain.getByRole('button', { name: /Export Full Backup/ }).click()
  ]);
  const backupRaw = await readFile(await backupDownload.path(), 'utf8');
  expect(backupRaw).not.toContain(secret);
  const backup = JSON.parse(backupRaw);
  expect(backup.app).toBe('Cove');
  expect(backup.version).toBe(8);
  expect(backup.settings.version).toBe(11);
  expect(backup.settings.mind).toEqual({ enabled: true, endpoint, model });
  expect(JSON.stringify(backup.settings)).not.toContain(secret);
  expect(JSON.stringify(backup.notes)).toContain('Mind: Harbor field notes');
  await settingsAgain.getByRole('button', { name: /Done/ }).click();
  await expect(settingsAgain).toHaveCount(0);

  // After a reload the key is still available for this tab session, requests reset to zero.
  await reloadCove(page);
  expect(await page.evaluate(() => sessionStorage.getItem('cove:mind-key'))).toBe(secret);
  expect(await page.evaluate(() => localStorage.getItem('cove:settings') || '')).not.toContain(secret);
  await openPaletteItem(page, 'Open Cove Mind', 'Open Cove Mind (optional AI)');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.modal-foot')).toContainText('Sent 0 requests this session');
  await expect(
    dialog.getByLabel('Provider API key (optional · this tab session only)')
  ).toHaveValue(secret);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

/* --------------------------------------------------------------------------
 * Onboarding
 * ------------------------------------------------------------------------ */

test('first-run onboarding controls network defaults, dismisses, and can be replayed from several entry points', async ({
  page
}) => {
  await openCove(page, { keepOnboarding: true });
  const dialog = page.getByRole('dialog', { name: 'Welcome to Cove' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#onboarding-title')).toBeFocused();
  await expect(dialog).toContainText('No account, no analytics, no Cove server.');

  const discover = dialog.getByLabel('Cove Discover & RSS headlines network requests');
  const weather = dialog.getByLabel('Weather forecast network requests');
  const metadata = dialog.getByLabel('Read Later metadata fetch network requests');
  const suggestions = dialog.getByLabel('Live search suggestions network requests');
  const favicons = dialog.getByLabel('Site favicons network requests');
  await expect(discover).toBeChecked();
  await expect(weather).toBeChecked();
  await expect(metadata).toBeChecked();
  await expect(suggestions).toBeChecked();
  await expect(favicons).toBeChecked();

  // Toggling a network feature saves immediately.
  await discover.uncheck();
  await expect(discover).not.toBeChecked();
  await expect
    .poll(async () => (await readSettings(page)).discoverOptIn)
    .toBe(false);

  // Start using Cove dismisses the tour and records both local flags.
  await dialog.getByRole('button', { name: 'Start using Cove' }).click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(async () => ({
      localStorageFlag: await page.evaluate(() =>
        localStorage.getItem('cove:onboardingDismissed')
      ),
      settingsFlag: (await readSettings(page)).onboardingDismissed
    }))
    .toEqual({ localStorageFlag: 'true', settingsFlag: true });

  // Finishing the tour keeps it closed after a reload.
  await reloadCove(page);
  await expect(page.getByRole('dialog', { name: 'Welcome to Cove' })).toHaveCount(0);

  // The palette replays the tour with the saved network choices intact.
  await openPaletteItem(page, 'Replay welcome tour', 'Replay welcome tour & network defaults');
  await expect(dialog).toBeVisible();
  await expect(discover).not.toBeChecked();
  await expect(weather).toBeChecked();

  // Escape dismisses the replayed tour.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(async () => (await readSettings(page)).onboardingDismissed)
    .toBe(true);

  // "Review privacy settings" dismisses the tour and lands on Settings → Privacy.
  await openPaletteItem(page, 'Replay welcome tour', 'Replay welcome tour & network defaults');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Review privacy settings' }).click();
  await expect(dialog).toHaveCount(0);
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole('heading', { level: 1, name: 'Privacy & Feeds' })).toBeVisible();
  await expect(settings.locator('.nav-item.active .nav-title')).toHaveText('Privacy & Feeds');
  await page.keyboard.press('Escape');
  await expect(settings).toHaveCount(0);

  // Settings → General can replay the tour, and the close button skips it.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const general = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(general).toBeVisible();
  await expect(general.getByRole('heading', { level: 1, name: 'General & Profile' })).toBeVisible();
  await general.getByRole('button', { name: 'Replay welcome tour' }).click();
  await expect(general).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(discover).not.toBeChecked();
  await dialog.getByRole('button', { name: 'Skip welcome tour' }).click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(async () => ({
      localStorageFlag: await page.evaluate(() =>
        localStorage.getItem('cove:onboardingDismissed')
      ),
      settingsFlag: (await readSettings(page)).onboardingDismissed
    }))
    .toEqual({ localStorageFlag: 'true', settingsFlag: true });
});

/* --------------------------------------------------------------------------
 * Deep Brown Noise
 * ------------------------------------------------------------------------ */

test('sound sanctuary exposes Deep Brown Noise and persists its mix level', async ({ page }) => {
  await openCove(page);
  await page.keyboard.press('m');
  const dialog = page.getByRole('dialog', { name: 'Cove Focus Sound Sanctuary' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.tex-trigger')).toContainText('Organic Background Textures (0 active)');

  await dialog.locator('.tex-trigger').click();
  const brownRow = dialog.locator('.track-row').filter({ hasText: 'Deep Brown Noise' });
  await expect(brownRow).toHaveCount(1);
  await expect(brownRow.locator('.track-name')).toHaveText('Deep Brown Noise');
  const slider = brownRow.getByLabel('Deep Brown Noise level');
  await expect(slider).toHaveValue('0');
  await expect(brownRow.locator('.track-pct')).toHaveText('0%');

  // Move the range control exactly as a pointer drag would: set the value, fire input.
  await slider.evaluate((element, value) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, '0.46');

  await expect(slider).toHaveValue('0.46');
  await expect(brownRow.locator('.track-pct')).toHaveText('46%');
  await expect(dialog.locator('.tex-trigger')).toContainText('Organic Background Textures (1 active)');
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return Math.round((stored.focus.soundMix.brown || 0) * 100) / 100;
    })
    .toBe(0.46);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // The saved mix level survives a reload and reopens in the drawer.
  await reloadCove(page);
  await page.keyboard.press('m');
  await expect(dialog).toBeVisible();
  await dialog.locator('.tex-trigger').click();
  const restoredRow = dialog.locator('.track-row').filter({ hasText: 'Deep Brown Noise' });
  await expect(restoredRow.getByLabel('Deep Brown Noise level')).toHaveValue('0.46');
  await expect(restoredRow.locator('.track-pct')).toHaveText('46%');
});
