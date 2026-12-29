import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, openCove, FIXED_NOW, APP_ORIGIN, clickDockTool, openDockTools } from './support';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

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

test('dashboard and overlays pass axe with zero violations', async ({ page }) => {
  test.setTimeout(120_000);
  await openCove(page);
  await expectAccessible(page, 'dashboard');

  const toolsPanel = await openDockTools(page);
  await expectAccessible(page, 'side dock tools');
  await page.keyboard.press('Escape');
  await expect(toolsPanel).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tools', exact: true })).toBeFocused();

  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectAccessible(page, 'command palette');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.keyboard.press('Control+j');
  await expect(page.locator('.sm-body')).toBeVisible();
  await expectAccessible(page, 'smart engine inspector');
  await page.keyboard.press('Escape');
  await expect(page.locator('.sm-body')).toHaveCount(0);

  await page.keyboard.press('m');
  await expect(page.locator('.ns-hero')).toBeVisible();
  await expectAccessible(page, 'sound mixer');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ns-hero')).toHaveCount(0);

  await clickDockTool(page, 'Tab Sessions');
  await expect(page.getByRole('dialog', { name: 'Tab Sessions' })).toBeVisible();
  await expectAccessible(page, 'tab sessions');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Tab Sessions' })).toHaveCount(0);

  await clickDockTool(page, 'Quick Capture');
  const capture = page.getByRole('dialog', { name: 'Quick Capture' });
  await expect(capture).toBeVisible();
  await expectAccessible(page, 'quick capture empty');
  await capture.getByLabel('Capture task').fill('Axe task');
  await capture.getByLabel('Capture task').press('Enter');
  await expect(capture.locator('.cap-row')).toHaveCount(1);
  await capture.getByRole('button', { name: 'Link', exact: true }).click();
  await capture
    .getByLabel('Capture link')
    .fill('Harbor story https://feeds.arstechnica.com/story');
  await capture.getByLabel('Capture link').press('Enter');
  await expect(capture.locator('.cap-row')).toHaveCount(2);
  await capture.getByRole('checkbox', { name: 'Mark task done: Axe task' }).click();
  await expect(capture.locator('.cap-row.done')).toHaveCount(1);
  await expectAccessible(page, 'quick capture inbox');
  await page.keyboard.press('Escape');
  await expect(capture).toHaveCount(0);

  await clickDockTool(page, 'Studio Gallery');
  await expect(page.getByRole('dialog', { name: /4K Atmospheric Scenes/ })).toBeVisible();
  await expectAccessible(page, 'studio gallery');
  await page.getByRole('button', { name: 'Close wallpaper gallery' }).click();
  await expect(page.locator('.gallery-sheet')).toHaveCount(0);

  await clickDockTool(page, 'Sidekick');
  const sidekick = page.getByRole('dialog', { name: 'Sidekick' });
  await expect(sidekick).toBeVisible();
  await expectAccessible(page, 'sidekick');
  await page.keyboard.press('Escape');
  await expect(sidekick).toHaveCount(0);
});

test('every settings section passes axe', async ({ page }) => {
  test.setTimeout(120_000);
  await openCove(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();

  const nav = settings.locator('.nav-item');
  const count = await nav.count();
  expect(count).toBe(12);

  for (let i = 0; i < count; i += 1) {
    const item = nav.nth(i);
    await item.click();
    await expect(item).toHaveClass(/active/);
    const label = (await item.locator('.nav-title').innerText()).trim();
    await expectAccessible(page, `settings: ${label}`);
  }

  await settings.getByRole('button', { name: /Done/ }).click();
  await expect(settings).toHaveCount(0);
});

test('edit layout toolbar and Cove News reader pass axe', async ({ page }) => {
  await openCove(page);

  await page.getByRole('button', { name: 'Edit layout' }).click();
  const toolbar = page.getByRole('region', { name: 'Customize Bento Grid' });
  await expect(toolbar).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Grid customization controls' })).toBeVisible();
  await expectAccessible(page, 'edit layout toolbar');
  await page.keyboard.press('Escape');
  await expect(toolbar).toHaveCount(0);

  await page.keyboard.press('d');
  await expect(page.locator('.stage-discover-section')).toContainText('tide pools');
  await page.getByRole('button', { name: 'Read Article' }).first().click();
  const reader = page.getByRole('dialog', { name: /Cove News/ });
  await expect(reader).toBeVisible();
  await expect(page.locator('.cn-article')).toContainText('shallow basin of rock and seawater');
  await expectAccessible(page, 'cove news reader');
  await page.keyboard.press('Escape');
  await expect(reader).toHaveCount(0);
});

test('workspace summary and populated session controls pass axe', async ({ page }) => {
  const freshAt = Date.now() + 86_400_000;
  await page.addInitScript(
    ({ freshAt, createdAt }) => {
      if (localStorage.getItem('cove:a11y-seeded')) return;
      localStorage.setItem(
        'cove:cove_real_workspace_tabs',
        JSON.stringify([
          {
            id: 901,
            windowId: 1,
            title: '(3) Inbox - Mail',
            url: 'https://mail.example.test/inbox',
            domain: 'mail.example.test',
            active: false,
            pinned: false,
            audible: false,
            muted: false,
            discarded: false,
            lastAccessed: freshAt,
            estimatedRamMb: 120,
            unreadCount: 3,
            inCurrentWindow: true,
            source: 'launched'
          },
          {
            id: 902,
            windowId: 1,
            title: 'Book Chapter',
            url: 'https://reading.example.test/book',
            domain: 'reading.example.test',
            active: false,
            pinned: false,
            audible: false,
            muted: false,
            discarded: false,
            lastAccessed: freshAt,
            estimatedRamMb: 120,
            unreadCount: 0,
            inCurrentWindow: true,
            source: 'launched',
            groupId: 77,
            groupTitle: 'Reading',
            groupColor: 'purple'
          },
          {
            id: 903,
            windowId: 2,
            title: 'Other Window',
            url: 'https://other.example.test/page',
            domain: 'other.example.test',
            active: false,
            pinned: false,
            audible: false,
            muted: false,
            discarded: false,
            lastAccessed: freshAt,
            estimatedRamMb: 120,
            unreadCount: 0,
            inCurrentWindow: false,
            source: 'launched'
          }
        ])
      );
      localStorage.setItem(
        'cove:sessions',
        JSON.stringify([
          {
            id: 'a11y-sess',
            name: 'Research Sprint',
            createdAt,
            context: 'work',
            tabs: [
              {
                url: 'https://alpha.test/docs',
                title: 'Alpha Docs',
                domain: 'alpha.test',
                groupName: 'Reading',
                pinned: true
              },
              {
                url: 'https://beta.test/inbox',
                title: 'Beta Mail',
                domain: 'beta.test'
              }
            ]
          }
        ])
      );
      localStorage.setItem('cove:a11y-seeded', '1');
    },
    { freshAt, createdAt: FIXED_NOW.getTime() }
  );

  await openCove(page);
  const widget = page.locator('.clean-tabs-widget');
  await expect(widget.getByRole('tab', { name: /Updates/ })).toBeVisible();
  await expect(widget.getByRole('group', { name: 'Workspace windows and tab groups' })).toBeVisible();
  await expectAccessible(page, 'dashboard workspace summary');

  await clickDockTool(page, 'Tab Sessions');
  const dialog = page.getByRole('dialog', { name: 'Tab Sessions' });
  await expect(dialog).toBeVisible();
  await dialog.locator('.session-expand').click();
  await expect(dialog.locator('.sess-tabs li')).toHaveCount(2);
  await expectAccessible(page, 'populated tab sessions');

  await dialog.getByRole('button', { name: 'Rename session Research Sprint' }).click();
  await expect(dialog.getByLabel('New name for session Research Sprint')).toBeFocused();
  await expectAccessible(page, 'tab sessions rename form');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Delete session Research Sprint' }).click();
  await expect(
    dialog.getByRole('button', { name: 'Confirm delete session Research Sprint' })
  ).toBeFocused();
  await expectAccessible(page, 'tab sessions delete confirmation');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('discover, focus, ambient, stillwater and stillness stages pass axe', async ({ page }) => {
  await openCove(page);

  await page.keyboard.press('d');
  await expect(page.locator('.stage-discover-section')).toContainText('tide pools');
  await expectAccessible(page, 'discover');
  await page.keyboard.press('d');

  await page.keyboard.press('3');
  await expect(page.locator('main.focus-sanctuary')).toBeVisible();
  await expectAccessible(page, 'focus sanctuary');

  await page.keyboard.press('2');
  await expect(page.locator('main.stage-ambient')).toBeVisible();
  await expectAccessible(page, 'ambient home');

  await page.keyboard.press('5');
  await expect(page.locator('main.stage-stillwater')).toBeVisible();
  await expectAccessible(page, 'stillwater home');

  await page.keyboard.press('4');
  await expect(page.locator('main.stage-stillness')).toBeVisible();
  await expectAccessible(page, 'stillness stage');
});

test('onboarding and empty Horizon modals pass axe', async ({ page }) => {
  // Keep Discover off so its background article prefetch cannot populate the Library.
  await page.addInitScript(() => {
    if (localStorage.getItem('cove:a11y-empty-seeded')) return;
    localStorage.setItem('cove:settings', JSON.stringify({ version: 11, discoverOptIn: false }));
    localStorage.setItem('cove:a11y-empty-seeded', '1');
  });
  await openCove(page, { keepOnboarding: true });

  const welcome = page.getByRole('dialog', { name: 'Welcome to Cove' });
  await expect(welcome).toBeVisible();
  await expectAccessible(page, 'onboarding welcome');
  await welcome.getByRole('button', { name: 'Start using Cove' }).click();
  await expect(welcome).toHaveCount(0);

  // Empty Focus Review
  await page.keyboard.press('3');
  await expect(page.getByRole('main', { name: 'Focus Sanctuary' })).toBeVisible();
  await page.getByRole('button', { name: 'Review week' }).click();
  const review = page.getByRole('dialog', { name: 'Focus Review' });
  await expect(review).toBeVisible();
  await expect(review.locator('.empty-note')).toBeVisible();
  await expectAccessible(page, 'focus review empty');
  await page.keyboard.press('Escape');
  await expect(review).toHaveCount(0);

  // Empty Library
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Command Palette' });
  const query = palette.locator('input').first();
  await query.fill('Open Library');
  await expect(palette.locator('.palette-item').filter({ hasText: 'Open Library' })).toBeVisible();
  await query.press('Enter');
  const library = page.getByRole('dialog', { name: 'Library' });
  await expect(library).toBeVisible();
  await expect(library.locator('.result-count')).not.toContainText('scanning');
  await expect(library.locator('.empty-note')).toContainText('Nothing in your Library yet');
  await expectAccessible(page, 'library empty');
  await page.keyboard.press('Escape');
  await expect(library).toHaveCount(0);

  // Unconfigured Cove Mind setup card
  await page.keyboard.press('Control+k');
  await expect(palette).toBeVisible();
  await query.fill('Open Cove Mind');
  await expect(
    palette.locator('.palette-item').filter({ hasText: 'Open Cove Mind (optional AI)' })
  ).toBeVisible();
  await query.press('Enter');
  const mind = page.getByRole('dialog', { name: 'Cove Mind' });
  await expect(mind).toBeVisible();
  await expect(mind.locator('.setup-card')).toBeVisible();
  await expectAccessible(page, 'cove mind setup');
  await page.keyboard.press('Escape');
  await expect(mind).toHaveCount(0);
});

test('populated focus review, library, and configured Cove Mind pass axe', async ({ page }) => {
  test.setTimeout(90_000);
  const sessionAt = FIXED_NOW.getTime() - 3_600_000;
  await page.route('**/api/mind/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        choices: [{ message: { role: 'assistant', content: '- [ ] First step\n- [ ] Second step' } }]
      })
    })
  );
  await page.addInitScript(
    ({ seededAt, endpoint }) => {
      if (localStorage.getItem('cove:a11y-horizon-seeded')) return;
      localStorage.setItem(
        'cove:settings',
        JSON.stringify({
          version: 11,
          discoverOptIn: false,
          focus: {
            totalFocusMinutes: 25,
            history: [
              {
                id: 'a11y-focus-1',
                completedAt: seededAt,
                minutes: 25,
                intention: 'Deep Work',
                neuralMode: 'deep_focus'
              }
            ]
          },
          mind: { enabled: true, endpoint, model: 'axe-model' }
        })
      );
      localStorage.setItem('cove:a11y-horizon-seeded', '1');
    },
    { seededAt: sessionAt, endpoint: `${APP_ORIGIN}/api/mind/chat` }
  );
  await openCove(page);

  // Populated Focus Review
  await page.keyboard.press('3');
  await page.getByRole('button', { name: 'Review week' }).click();
  const review = page.getByRole('dialog', { name: 'Focus Review' });
  await expect(review).toBeVisible();
  await expect(review.locator('.session-card')).toHaveCount(1);
  await expectAccessible(page, 'focus review populated');
  await review.getByRole('button', { name: 'Done' }).click();
  await expect(review).toHaveCount(0);
  await page.keyboard.press('1');
  await expect(page.getByRole('heading', { level: 2, name: 'Quick Access' })).toBeVisible();

  // Seed one Read Later item so the Library shows a populated card and remove confirmation.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('cove_local_db', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('read_later', 'readwrite');
          const store = tx.objectStore('read_later');
          store.clear();
          store.put({
            id: 'rl-a11y',
            url: 'https://example.test/story/axe-harbor',
            title: 'Axe harbor article',
            domain: 'example.test',
            description: 'A short local summary for accessibility checks.',
            contentHtml:
              '<p>Axe harbor article body text. Reading the small signals that guide boats home at dusk, with enough words to count as an offline copy.</p>',
            readingTimeMin: 2,
            tags: ['coast'],
            addedAt: Date.now(),
            read: false
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      })
  );
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('.floating-weather-card .fw-temp:not(.loading)')).toBeVisible({
    timeout: 7_500
  });

  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Command Palette' });
  const query = palette.locator('input').first();
  await query.fill('Open Library');
  await expect(palette.locator('.palette-item').filter({ hasText: 'Open Library' })).toBeVisible();
  await query.press('Enter');
  const library = page.getByRole('dialog', { name: 'Library' });
  await expect(library).toBeVisible();
  await expect(library.locator('.lib-card')).toHaveCount(1);
  await expect(library.locator('.result-count')).toHaveText('1 of 1 · 1 offline');
  await expectAccessible(page, 'library populated');
  await library.getByRole('button', { name: 'Remove Axe harbor article from Read Later' }).click();
  await expect(library.getByRole('button', { name: 'Confirm remove' })).toBeVisible();
  await expectAccessible(page, 'library remove confirmation');
  await library.getByRole('button', { name: 'Cancel' }).click();
  await page.keyboard.press('Escape');
  await expect(library).toHaveCount(0);

  // Configured Cove Mind: form, reply, and confirmed write states.
  await page.keyboard.press('Control+k');
  await expect(palette).toBeVisible();
  await query.fill('Open Cove Mind');
  await expect(
    palette.locator('.palette-item').filter({ hasText: 'Open Cove Mind (optional AI)' })
  ).toBeVisible();
  await query.press('Enter');
  const mind = page.getByRole('dialog', { name: 'Cove Mind' });
  await expect(mind).toBeVisible();
  await expect(mind.locator('.configured-row')).toContainText('axe-model');
  await expectAccessible(page, 'cove mind configured');
  await mind.getByRole('group', { name: 'Source type' }).getByRole('button', { name: 'Paste text' }).click();
  await mind.getByLabel('Title (optional)').fill('Axe field notes');
  await mind.getByLabel('Text to send').fill('A short pasted source for accessibility checks.');
  await mind.getByRole('button', { name: 'Ask Cove Mind · Summarize' }).click();
  const reply = mind.getByRole('region', { name: 'Cove Mind reply' });
  await expect(reply).toBeVisible();
  await expect(reply).toContainText('First step');
  await expectAccessible(page, 'cove mind reply');
  await reply.getByRole('button', { name: 'Add as new note' }).click();
  await expect(mind.getByRole('group', { name: 'Confirm note write' })).toBeVisible();
  await expectAccessible(page, 'cove mind confirm write');
  await mind.getByRole('group', { name: 'Confirm note write' }).getByRole('button', { name: 'Confirm write' }).click();
  await expect(mind.getByRole('group', { name: 'Confirm note write' })).toHaveCount(0);
  await expectAccessible(page, 'cove mind after write');
  await page.keyboard.press('Escape');
  await expect(mind).toHaveCount(0);
});
