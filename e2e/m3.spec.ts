import type { Page } from '@playwright/test';
import { test, expect, openCove, FIXED_NOW, clickDockTool } from './support';

interface SeedTab {
  id: number;
  windowId: number;
  title: string;
  url: string;
  domain: string;
  active: boolean;
  pinned: boolean;
  audible: boolean;
  muted: boolean;
  discarded: boolean;
  lastAccessed: number;
  estimatedRamMb: number;
  unreadCount: number;
  inCurrentWindow: boolean;
  source: 'launched';
  groupId?: number;
  groupTitle?: string;
  groupColor?: string;
}

const GROUP_COLORS = [
  'grey',
  'blue',
  'red',
  'yellow',
  'green',
  'pink',
  'purple',
  'cyan',
  'orange'
];

function makeTab(overrides: Partial<SeedTab> & Pick<SeedTab, 'id' | 'url'>): SeedTab {
  const url = overrides.url;
  const domain = overrides.domain ?? new URL(url).hostname.replace(/^www\./, '');
  return {
    windowId: 1,
    title: `Tab ${overrides.id}`,
    active: false,
    pinned: false,
    audible: false,
    muted: false,
    discarded: false,
    lastAccessed: FIXED_NOW.getTime(),
    estimatedRamMb: 120,
    unreadCount: 0,
    inCurrentWindow: true,
    source: 'launched',
    ...overrides,
    url,
    domain
  };
}

interface SeedSession {
  id: string;
  name: string;
  createdAt: number;
  updatedAt?: number;
  context: 'work' | 'personal';
  tabs: {
    url: string;
    title: string;
    domain: string;
    groupName?: string;
    pinned?: boolean;
  }[];
}

/**
 * Seeds the standalone workspace stream once before the app boots and stubs
 * window.open so restore/focus actions cannot open real external pages.
 */
async function seedWorkspace(
  page: Page,
  tabs: SeedTab[],
  sessions: SeedSession[] = []
): Promise<void> {
  await page.addInitScript(
    ({ tabs, sessions }) => {
      (window as unknown as { __coveOpened?: string[] }).__coveOpened = [];
      window.open = ((url?: string | URL) => {
        (window as unknown as { __coveOpened: string[] }).__coveOpened.push(String(url));
        return null;
      }) as typeof window.open;

      if (localStorage.getItem('cove:m3-seeded')) return;
      localStorage.setItem('cove:cove_real_workspace_tabs', JSON.stringify(tabs));
      localStorage.setItem('cove:sessions', JSON.stringify(sessions));
      localStorage.setItem('cove:m3-seeded', '1');
    },
    { tabs, sessions }
  );
}

async function readStoredWorkspace(page: Page): Promise<SeedTab[]> {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem('cove:cove_real_workspace_tabs') || '[]')
  );
}

async function readStoredSessions(page: Page): Promise<SeedSession[]> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cove:sessions') || '[]'));
}

test('saves scoped snapshots, restores grouped tabs, persists locally, and lazy-loads', async ({
  page,
  network
}) => {
  await seedWorkspace(page, [
    makeTab({
      id: 101,
      url: 'https://alpha.test/docs',
      title: 'Alpha Docs',
      pinned: true,
      groupTitle: 'Reading',
      groupColor: 'purple'
    }),
    makeTab({ id: 102, url: 'https://beta.test/inbox', title: 'Beta Mail' }),
    makeTab({
      id: 103,
      windowId: 2,
      inCurrentWindow: false,
      url: 'https://gamma.test/page',
      title: 'Gamma Other Window'
    })
  ]);

  await openCove(page);

  // Tab Sessions is a lazy surface: not fetched on first paint.
  expect(
    network.requestedPaths.some((path) => path.includes('/assets/TabSessionsModal-')),
    'TabSessionsModal must not load on first paint'
  ).toBe(false);

  const widget = page.locator('.clean-tabs-widget');
  await expect(widget.locator('.foot-stat')).toContainText('3 live workspace items');
  await expect(widget.locator('.foot-stat')).toContainText('2 windows');
  await expect(widget.getByRole('button', { name: 'Sessions (0)' })).toBeVisible();

  const toolsButton = page.getByRole('button', { name: 'Tools', exact: true });
  await clickDockTool(page, 'Tab Sessions');
  const dialog = page.getByRole('dialog', { name: 'Tab Sessions' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  expect(
    network.requestedPaths.some((path) => path.includes('/assets/TabSessionsModal-')),
    'opening Tab Sessions should lazy-load its chunk'
  ).toBe(true);

  // Scope counters reflect only current-window http(s) tabs vs all windows.
  const thisWindow = dialog.getByRole('button', { name: 'This window (2)' });
  const allWindows = dialog.getByRole('button', { name: 'All windows (3)' });
  await expect(thisWindow).toHaveAttribute('aria-pressed', 'true');
  await expect(allWindows).toHaveAttribute('aria-pressed', 'false');
  await expect(dialog.locator('.modal-head')).toContainText('Saved locally (0/200)');

  // Saving the current window keeps group names and pins, trims the name, and excludes other windows.
  await dialog.getByLabel('Session name').fill('  Research   Sprint  ');
  await dialog.getByRole('button', { name: 'Save snapshot' }).click();
  const cards = dialog.locator('.session-card');
  await expect(cards).toHaveCount(1);
  const research = cards.filter({ hasText: 'Research Sprint' });
  await expect(research.locator('.sess-meta')).toContainText('2 tabs');
  await expect(research.locator('.sess-meta')).toContainText('1 group');
  await expect(research.locator('.sess-meta')).toContainText('work');
  await expect(dialog.getByLabel('Session name')).toHaveValue('');
  await expect(dialog.locator('.modal-head')).toContainText('Saved locally (1/200)');

  const afterCurrent = await readStoredSessions(page);
  expect(afterCurrent).toHaveLength(1);
  expect(afterCurrent[0].name).toBe('Research Sprint');
  expect(afterCurrent[0].tabs.map((tab) => tab.url)).toEqual([
    'https://alpha.test/docs',
    'https://beta.test/inbox'
  ]);
  expect(afterCurrent[0].tabs[0]).toMatchObject({
    title: 'Alpha Docs',
    domain: 'alpha.test',
    groupName: 'Reading',
    pinned: true
  });
  expect(afterCurrent[0].tabs[1].groupName).toBeUndefined();
  expect(afterCurrent[0].tabs[1].pinned).toBeUndefined();

  // Expanded session rows show group tags and pin markers.
  await research.locator('.session-expand').click();
  const expandedRows = research.locator('.sess-tabs li');
  await expect(expandedRows).toHaveCount(2);
  await expect(expandedRows.nth(0).locator('.group-tag')).toContainText('Reading');
  await expect(expandedRows.nth(0).locator('.group-tag .group-dot')).toBeVisible();
  await expect(expandedRows.nth(0).locator('.pin-tag')).toContainText('Pinned');
  await expect(expandedRows.nth(0).locator('a')).toHaveAttribute(
    'href',
    'https://alpha.test/docs'
  );
  await expect(expandedRows.nth(1).locator('.group-tag')).toHaveCount(0);
  await expect(expandedRows.nth(1).locator('.pin-tag')).toHaveCount(0);

  // All-windows scope captures tabs from other windows too.
  await allWindows.click();
  await expect(allWindows).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('.scope-hint')).toContainText('across open windows');
  await dialog.getByLabel('Session name').fill('Everything');
  await dialog.getByRole('button', { name: 'Save snapshot' }).click();
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('Everything');
  await expect(cards.nth(0).locator('.sess-meta')).toContainText('3 tabs');
  await expect(dialog.locator('.modal-head')).toContainText('Saved locally (2/200)');

  const afterAll = await readStoredSessions(page);
  expect(afterAll[0].name).toBe('Everything');
  expect(afterAll[0].tabs.map((tab) => tab.url)).toEqual([
    'https://alpha.test/docs',
    'https://beta.test/inbox',
    'https://gamma.test/page'
  ]);

  // Restoring recreates the saved tabs in the workspace without closing existing tabs.
  await research.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.locator('.cove-toast')).toContainText('Restored "Research Sprint" (2 tabs)');
  const opened = await page.evaluate(
    () => (window as unknown as { __coveOpened: string[] }).__coveOpened
  );
  expect(opened).toEqual(['https://alpha.test/docs']);
  const afterRestore = await readStoredWorkspace(page);
  expect(afterRestore).toHaveLength(5);
  expect(afterRestore.slice(0, 2).map((tab) => tab.url)).toEqual([
    'https://alpha.test/docs',
    'https://beta.test/inbox'
  ]);
  expect(afterRestore[0]).toMatchObject({ pinned: true, groupTitle: 'Reading' });
  expect(afterRestore[1].pinned).toBe(false);
  expect(afterRestore[1].groupTitle).toBeUndefined();

  // Closing the modal returns focus to the dock trigger and refreshes workspace stats.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(toolsButton).toBeFocused();
  await expect(widget.locator('.foot-stat')).toContainText('5 live workspace items');
  await expect(widget.getByRole('button', { name: 'Sessions (2)' })).toBeVisible();

  // Reload keeps saved sessions and restored workspace tabs in local storage.
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(widget.locator('.foot-stat')).toContainText('5 live workspace items');
  await expect(widget.getByRole('button', { name: 'Sessions (2)' })).toBeVisible();
  await widget.getByRole('button', { name: 'Sessions (2)' }).click();
  const reopened = page.getByRole('dialog', { name: 'Tab Sessions' });
  await expect(reopened).toBeVisible();
  await expect(reopened.locator('.session-card')).toHaveCount(2);
  await expect(reopened.locator('.session-card').filter({ hasText: 'Research Sprint' })).toContainText(
    '2 tabs'
  );
  await expect(reopened.locator('.session-card').filter({ hasText: 'Everything' })).toContainText(
    '3 tabs'
  );
});

test('validates pasted links, renames, recaptures, confirms delete, and traps focus', async ({
  page
}) => {
  await seedWorkspace(
    page,
    [
      makeTab({ id: 201, url: 'https://alpha.test/a', title: 'Alpha A' }),
      makeTab({ id: 202, url: 'https://beta.test/b', title: 'Beta B' }),
      makeTab({
        id: 203,
        windowId: 2,
        inCurrentWindow: false,
        url: 'https://gamma.test/c',
        title: 'Gamma C'
      })
    ],
    [
      {
        id: 'seed-old',
        name: 'Old Snapshot',
        createdAt: FIXED_NOW.getTime() - 3_600_000,
        context: 'work',
        tabs: [{ url: 'https://old.test/only', title: 'Old Only', domain: 'old.test' }]
      }
    ]
  );

  await openCove(page);
  await clickDockTool(page, 'Tab Sessions');
  const dialog = page.getByRole('dialog', { name: 'Tab Sessions' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();

  const cards = dialog.locator('.session-card');
  await expect(cards).toHaveCount(1);
  const oldCard = () => dialog.locator('.session-card').filter({ hasText: 'Old Snapshot' });
  await expect(oldCard().locator('.sess-meta')).toContainText('1 tab');

  // Tab focus wraps from the last control to the first, and Shift+Tab wraps back.
  await oldCard().getByRole('button', { name: 'Delete session Old Snapshot' }).focus();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Close Tab Sessions' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(oldCard().getByRole('button', { name: 'Delete session Old Snapshot' })).toBeFocused();

  // Manual paste rejects hostile/non-http(s) links without creating a session.
  const pasteToggle = dialog.getByRole('button', { name: '+ Paste URLs' });
  await pasteToggle.click();
  await expect(pasteToggle).toHaveAttribute('aria-expanded', 'true');
  await dialog.getByLabel('Session name for pasted links').fill('Pasted Mix');
  await dialog
    .getByLabel('Links to save, one URL per line')
    .fill('javascript:alert(1)\ndata:text/html,<b>x</b>\nhttps://user:pass@example.test/secret');
  await dialog.getByRole('button', { name: 'Create Session' }).click();
  await expect(page.locator('.cove-toast')).toContainText('No valid http(s) links found');
  await expect(cards).toHaveCount(1);
  await expect(dialog.getByLabel('Links to save, one URL per line')).toBeVisible();

  // Valid paste lines normalize bare hosts and collapse duplicates; invalid lines are dropped.
  await dialog
    .getByLabel('Links to save, one URL per line')
    .fill('example.test/one\nhttps://example.test/one\nftp://example.test/file\nhttps://example.test/two');
  await dialog.getByRole('button', { name: 'Create Session' }).click();
  await expect(cards).toHaveCount(2);
  await expect(dialog.getByLabel('Links to save, one URL per line')).toHaveCount(0);
  const pasted = () => dialog.locator('.session-card').filter({ hasText: 'Pasted Mix' });
  await expect(pasted().locator('.sess-meta')).toContainText('2 tabs');
  const afterPaste = await readStoredSessions(page);
  expect(afterPaste).toHaveLength(2);
  expect(afterPaste[0].name).toBe('Pasted Mix');
  expect(afterPaste[0].tabs.map((tab) => tab.url)).toEqual([
    'https://example.test/one',
    'https://example.test/two'
  ]);

  // Inline rename rejects blank names, trims whitespace, and saves through Enter or button.
  await pasted().getByRole('button', { name: 'Rename session Pasted Mix' }).click();
  const renameInput = dialog.getByLabel('New name for session Pasted Mix');
  await expect(renameInput).toBeFocused();
  await renameInput.fill('   ');
  await renameInput.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Session name cannot be empty');
  await expect(renameInput).toBeVisible();
  await expect(renameInput).toBeFocused();
  await renameInput.fill('  Deep   Work  ');
  await renameInput.press('Enter');
  await expect(dialog.locator('.rename-form')).toHaveCount(0);
  const deepWork = () => dialog.locator('.session-card').filter({ hasText: 'Deep Work' });
  await expect(deepWork().locator('.sess-title')).toHaveText('Deep Work');
  await expect(dialog).toBeFocused();
  expect((await readStoredSessions(page)).find((s) => s.id !== 'seed-old')?.name).toBe('Deep Work');

  // Escape while inline-renaming cancels only the rename, not the whole dialog.
  await deepWork().getByRole('button', { name: 'Rename session Deep Work' }).click();
  const renameAgain = dialog.getByLabel('New name for session Deep Work');
  await expect(renameAgain).toBeFocused();
  await renameAgain.fill('Should Not Save');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.rename-form')).toHaveCount(0);
  await expect(deepWork().locator('.sess-title')).toHaveText('Deep Work');
  await expect(dialog).toBeFocused();
  expect((await readStoredSessions(page)).find((s) => s.id !== 'seed-old')?.name).toBe('Deep Work');

  // Recapture replaces the saved tabs with current-window http(s) tabs and stamps updatedAt.
  await oldCard().getByRole('button', { name: 'Recapture session Old Snapshot from current window' }).click();
  await expect(page.locator('.cove-toast')).toContainText('Updated "Old Snapshot" (2 tabs)');
  await expect(oldCard().locator('.sess-meta')).toContainText('2 tabs');
  await expect(oldCard().locator('.sess-meta')).toContainText('updated');
  const afterRecapture = await readStoredSessions(page);
  const recaptured = afterRecapture.find((s) => s.id === 'seed-old');
  expect(recaptured?.tabs.map((tab) => tab.url)).toEqual([
    'https://alpha.test/a',
    'https://beta.test/b'
  ]);
  expect(recaptured?.updatedAt).toBe(FIXED_NOW.getTime());

  // Two-step delete: Cancel and Escape both keep the session; confirmation receives focus.
  await oldCard().getByRole('button', { name: 'Delete session Old Snapshot' }).click();
  const confirmDelete = oldCard().getByRole('button', {
    name: 'Confirm delete session Old Snapshot'
  });
  await expect(confirmDelete).toBeVisible();
  await expect(confirmDelete).toBeFocused();
  await expect(oldCard()).toContainText('Remove?');
  await oldCard().getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(confirmDelete).toHaveCount(0);
  await expect(dialog).toBeFocused();
  expect((await readStoredSessions(page)).some((s) => s.id === 'seed-old')).toBe(true);

  await oldCard().getByRole('button', { name: 'Delete session Old Snapshot' }).click();
  await expect(confirmDelete).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(confirmDelete).toHaveCount(0);
  await expect(dialog).toBeFocused();
  expect((await readStoredSessions(page)).some((s) => s.id === 'seed-old')).toBe(true);

  await oldCard().getByRole('button', { name: 'Delete session Old Snapshot' }).click();
  await confirmDelete.click();
  await expect(page.locator('.cove-toast')).toContainText('Removed session "Old Snapshot"');
  await expect(cards).toHaveCount(1);
  await expect(oldCard()).toHaveCount(0);
  await expect(dialog).toBeFocused();
  const afterDelete = await readStoredSessions(page);
  expect(afterDelete.map((s) => s.name)).toEqual(['Deep Work']);

  // Closing returns focus to the opener.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tools', exact: true })).toBeFocused();
});

test('surfaces updates filter, per-window domain grouping, group chips, and empty filter copy', async ({
  page
}) => {
  // Use a future-relative timestamp so the triage worker (which reads Date.now()
  // with the real clock) never classifies these seeded tabs as stale.
  const freshAt = Date.now() + 86_400_000;
  await seedWorkspace(page, [
    makeTab({
      id: 301,
      title: '(3) Inbox - Mail',
      url: 'https://mail.example.test/inbox',
      unreadCount: 3,
      lastAccessed: freshAt
    }),
    makeTab({
      id: 302,
      title: '[1] Threads - Chat',
      url: 'https://chat.example.test/rooms',
      unreadCount: 1,
      lastAccessed: freshAt
    }),
    makeTab({
      id: 303,
      title: 'News A',
      url: 'https://news.example.test/a',
      lastAccessed: freshAt
    }),
    makeTab({
      id: 304,
      title: 'News B',
      url: 'https://news.example.test/b',
      lastAccessed: freshAt
    }),
    makeTab({
      id: 305,
      title: 'Book Chapter',
      url: 'https://reading.example.test/book',
      groupId: 77,
      groupTitle: 'Reading',
      groupColor: 'purple',
      lastAccessed: freshAt
    }),
    makeTab({
      id: 306,
      windowId: 2,
      inCurrentWindow: false,
      title: 'Other Window',
      url: 'https://other.example.test/page',
      lastAccessed: freshAt
    })
  ]);

  await openCove(page);
  const widget = page.locator('.clean-tabs-widget');
  await expect(widget.locator('.foot-stat')).toContainText('6 live workspace items');
  await expect(widget.locator('.foot-stat')).toContainText('2 windows');
  await expect(widget.locator('.foot-stat')).toContainText('1 group');

  // Existing browser group shows as a colored row tag and workspace summary chip.
  const bookRow = widget.locator('.capsule-row').filter({ hasText: 'Book Chapter' });
  await expect(bookRow.locator('.micro-tag.group')).toContainText('Reading');
  await expect(bookRow.locator('.micro-tag.group .grp-dot')).toHaveCSS(
    'background-color',
    'rgb(168, 85, 247)'
  );
  const summary = widget.getByRole('group', { name: 'Workspace windows and tab groups' });
  await expect(summary).toContainText('2 windows');
  await expect(summary).toContainText('1 group');
  await expect(summary.locator('.ct-group-chip')).toHaveCount(1);
  await expect(summary.locator('.ct-group-chip')).toContainText('Reading');
  await expect(summary.locator('.ct-group-chip')).toContainText('1');

  // Updates filter surfaces tabs with unread badges and opens the first one.
  const updatesTab = widget.getByRole('tab', { name: /Updates/ });
  await expect(updatesTab).toContainText('Updates');
  await expect(updatesTab).toContainText('2');
  await updatesTab.click();
  await expect(updatesTab).toHaveAttribute('aria-selected', 'true');
  const updateRows = widget.locator('.capsule-row');
  await expect(updateRows).toHaveCount(2);
  await expect(updateRows.nth(0)).toContainText('Inbox - Mail');
  await expect(updateRows.nth(0).locator('.micro-tag.accent')).toContainText('3 new');
  await expect(updateRows.nth(1)).toContainText('Threads - Chat');
  await expect(updateRows.nth(1).locator('.micro-tag.accent')).toContainText('1 new');

  const openFirst = widget.getByRole('button', { name: 'Open first (2)' });
  await expect(openFirst).toBeVisible();
  await openFirst.click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __coveOpened: string[] }).__coveOpened)
    )
    .toEqual(['https://mail.example.test/inbox']);
  await expect
    .poll(async () => (await readStoredWorkspace(page)).find((tab) => tab.id === 301)?.active)
    .toBe(true);
  const afterFocus = await readStoredWorkspace(page);
  expect(afterFocus.find((tab) => tab.id === 302)?.active).toBe(false);

  // Back to Open filter, then group multi-tab domains per window.
  await widget.getByRole('tab', { name: /Open/ }).click();
  await expect(widget.locator('.capsule-row')).toHaveCount(6);
  const groupButton = widget.getByRole('button', { name: 'Group 1 domain' });
  await expect(groupButton).toBeVisible();
  await groupButton.click();
  await expect(page.locator('.cove-toast')).toContainText('Grouped 1 domain cluster(s)');
  await expect(widget.getByRole('button', { name: /Group \d+ domain/ })).toHaveCount(0);

  const grouped = await readStoredWorkspace(page);
  for (const id of [303, 304]) {
    const tab = grouped.find((item) => item.id === id);
    expect(tab?.groupTitle).toBe('news');
    expect(GROUP_COLORS).toContain(tab?.groupColor);
  }
  // Existing groups and pinned/single-domain tabs are untouched.
  expect(grouped.find((tab) => tab.id === 305)?.groupTitle).toBe('Reading');
  expect(grouped.find((tab) => tab.id === 301)?.groupTitle).toBeUndefined();
  expect(grouped.find((tab) => tab.id === 306)?.groupTitle).toBeUndefined();

  await expect(summary).toContainText('2 windows');
  await expect(summary).toContainText('2 groups');
  await expect(summary.locator('.ct-group-chip')).toHaveCount(2);
  await expect(summary).toContainText('news');
  const newsRow = widget.locator('.capsule-row').filter({ hasText: 'News A' });
  await expect(newsRow.locator('.micro-tag.group')).toContainText('news');

  // Filter with no matching tabs gets a clear empty state message.
  await widget.getByRole('tab', { name: /Stale/ }).click();
  await expect(widget.locator('.ct-empty')).toHaveText('All clear — zero stale tabs right now.');
  await expect(widget.locator('.capsule-row')).toHaveCount(0);
});

test('command palette exposes window-aware save, recapture, restore, and grouping commands', async ({
  page
}) => {
  await seedWorkspace(
    page,
    [
      makeTab({ id: 401, url: 'https://alpha.test/x', title: 'Alpha Tab' }),
      makeTab({ id: 402, url: 'https://beta.test/y', title: 'Beta Tab' }),
      makeTab({
        id: 403,
        windowId: 2,
        inCurrentWindow: false,
        url: 'https://gamma.test/z',
        title: 'Gamma Tab'
      })
    ],
    [
      {
        id: 'seed-brief',
        name: 'Morning Brief',
        createdAt: FIXED_NOW.getTime() - 60_000,
        context: 'work',
        tabs: [{ url: 'https://old.test/story', title: 'Old Story', domain: 'old.test' }]
      }
    ]
  );

  await openCove(page);
  await page.keyboard.press('Control+k');
  let palette = page.getByRole('dialog', { name: 'Command Palette' });
  await expect(palette).toBeVisible();
  const input = palette.locator('.palette-input-row input');

  // Save all windows command appears only with multiple windows and captures every window.
  await input.fill('save all windows');
  const saveAll = palette.getByRole('option').filter({ hasText: 'Save all windows as session' });
  await expect(saveAll).toBeVisible();
  await expect(saveAll.locator('.p-sub')).toContainText('3 tabs across 2 windows');
  await saveAll.click();
  await expect(palette).toHaveCount(0);

  const afterSaveAll = await readStoredSessions(page);
  expect(afterSaveAll).toHaveLength(2);
  expect(afterSaveAll[0].name).toMatch(/^Work · /);
  expect(afterSaveAll[0].tabs.map((tab) => tab.url)).toEqual([
    'https://alpha.test/x',
    'https://beta.test/y',
    'https://gamma.test/z'
  ]);

  // Recapture-latest command replaces the latest session with current-window tabs.
  await page.keyboard.press('Control+k');
  palette = page.getByRole('dialog', { name: 'Command Palette' });
  await expect(palette).toBeVisible();
  await palette.locator('.palette-input-row input').fill('recapture');
  const recapture = palette.getByRole('option').filter({ hasText: 'Recapture "Work' });
  await expect(recapture).toBeVisible();
  await expect(recapture.locator('.p-sub')).toContainText(
    'Replaces its saved tabs with 2 current window tabs'
  );
  await recapture.click();
  await expect(palette).toHaveCount(0);

  const afterRecapture = await readStoredSessions(page);
  expect(afterRecapture[0].tabs.map((tab) => tab.url)).toEqual([
    'https://alpha.test/x',
    'https://beta.test/y'
  ]);
  expect(afterRecapture[0].updatedAt).toBe(FIXED_NOW.getTime());
  expect(afterRecapture[1].id).toBe('seed-brief');

  // Manage sessions command opens the modal with updated copy.
  await page.keyboard.press('Control+k');
  palette = page.getByRole('dialog', { name: 'Command Palette' });
  await palette.locator('.palette-input-row input').fill('browse restore');
  const manage = palette
    .getByRole('option')
    .filter({ hasText: 'Browse & restore saved tab sessions' });
  await expect(manage).toBeVisible();
  await expect(manage.locator('.p-sub')).toContainText('2 saved · rename, recapture, restore, delete');
  await manage.click();
  await expect(palette).toHaveCount(0);
  const sessionsDialog = page.getByRole('dialog', { name: 'Tab Sessions' });
  await expect(sessionsDialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sessionsDialog).toHaveCount(0);

  // Group command reflects per-window colored groups.
  await page.keyboard.press('Control+k');
  palette = page.getByRole('dialog', { name: 'Command Palette' });
  await palette.locator('.palette-input-row input').fill('group tabs by domain');
  const group = palette
    .getByRole('option')
    .filter({ hasText: 'Group open tabs by domain (per window)' });
  await expect(group).toBeVisible();
  await expect(group.locator('.p-sub')).toContainText(
    'Creates colored browser tab groups for multi-tab domains in each window'
  );
  await page.keyboard.press('Escape');
  await expect(palette).toHaveCount(0);
});
