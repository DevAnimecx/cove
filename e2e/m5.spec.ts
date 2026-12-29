import type { Page } from '@playwright/test';
import { test, expect, openCove, FIXED_NOW, openDockTool } from './support';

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
}

function makeTab(overrides: Partial<SeedTab> & Pick<SeedTab, 'id' | 'url'>): SeedTab {
  const url = overrides.url;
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
    domain: overrides.domain ?? new URL(url).hostname.replace(/^www\./, '')
  };
}

async function seedSidekickData(page: Page): Promise<void> {
  const tabs = [
    makeTab({ id: 201, url: 'https://alpha.test/docs', title: 'Alpha Docs' }),
    makeTab({ id: 202, url: 'https://alpha.test/pricing', title: 'Alpha Pricing' }),
    makeTab({ id: 203, url: 'https://beta.test/notes', title: 'Beta Notes' })
  ];
  const captures = [
    { id: 'cap-open-1', kind: 'task', text: 'Water the tide-pool notes', createdAt: FIXED_NOW.getTime() },
    { id: 'cap-open-2', kind: 'link', text: 'Harbor story', url: 'https://example.test/story', createdAt: FIXED_NOW.getTime() },
    { id: 'cap-done', kind: 'task', text: 'Finished task', done: true, createdAt: FIXED_NOW.getTime() }
  ];
  const sessions = [
    {
      id: 'sess-seed',
      name: 'Morning Harbor',
      createdAt: FIXED_NOW.getTime(),
      context: 'work',
      tabs: [{ url: 'https://alpha.test/docs', title: 'Alpha Docs', domain: 'alpha.test' }]
    }
  ];
  await page.addInitScript(
    ({ tabs, captures, sessions }) => {
      if (localStorage.getItem('cove:m5-seeded')) return;
      localStorage.setItem('cove:cove_real_workspace_tabs', JSON.stringify(tabs));
      localStorage.setItem('cove:captures', JSON.stringify(captures));
      localStorage.setItem('cove:sessions', JSON.stringify(sessions));
      localStorage.setItem('cove:m5-seeded', '1');
    },
    { tabs, captures, sessions }
  );
}

test('sidekick lazy-loads from the dock and shortcut, traps focus, and restores focus', async ({
  page,
  network
}) => {
  await openCove(page);
  expect(
    network.requestedPaths.some((path) => path.includes('/assets/SidekickPanel-')),
    'SidekickPanel must not load on first paint'
  ).toBe(false);

  const toolsButton = page.getByRole('button', { name: 'Tools', exact: true });
  const dockButton = await openDockTool(page, 'Sidekick');
  await expect(dockButton).toHaveAttribute('data-tip', 'Sidekick · S');
  await dockButton.click();

  const dialog = page.getByRole('dialog', { name: 'Sidekick' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  expect(
    network.requestedPaths.some((path) => path.includes('/assets/SidekickPanel-')),
    'opening Sidekick should lazy-load its chunk'
  ).toBe(true);

  await expect(dialog.locator('.sk-context')).toContainText('Plan · Bento Dashboard');
  await expect(dialog).toContainText('A quiet snapshot of what is already open on this device.');
  await expect(dialog).toContainText('Inbox is clear.');
  await expect(dialog).toContainText('No focus session running');
  await expect(dialog).toContainText('Nothing logged today yet');

  // Focus wraps inside the panel: Shift+Tab from the dialog lands on the last button.
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Open Tab Sessions' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Close Sidekick' })).toBeFocused();

  // Escape closes the panel and returns focus to the dock trigger.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(toolsButton).toBeFocused();

  // The `S` shortcut opens the same surface from the dashboard.
  await page.locator('.cove-viewport').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('s');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('sidekick summarizes local state and hands off to capture, focus, sessions, and palette', async ({
  page
}) => {
  await seedSidekickData(page);
  await openCove(page);

  // Inline palette capture feeds the reactive Sidekick snapshot.
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Command Palette' });
  const query = palette.locator('input').first();
  await query.fill('todo: Check the tide charts');
  await query.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Task captured.');

  await page.keyboard.press('s');
  const dialog = page.getByRole('dialog', { name: 'Sidekick' });
  await expect(dialog).toBeVisible();

  const inboxBlock = dialog.getByRole('region', { name: 'Quick Capture inbox' });
  await expect(inboxBlock.locator('.sk-count')).toHaveText('3');
  await expect(inboxBlock).toContainText('Check the tide charts');
  await expect(inboxBlock).toContainText('Water the tide-pool notes');
  await expect(inboxBlock).toContainText('Harbor story');

  const workspaceBlock = dialog.getByRole('region', { name: 'Workspace' });
  await expect(workspaceBlock).toContainText('3 open tabs · 1 window · 0 groups');
  await expect(workspaceBlock).toContainText('1 saved session');
  await expect(workspaceBlock.locator('.sk-chips')).toContainText('1 duplicate');

  const readBlock = dialog.getByRole('region', { name: 'Read Later' });
  await expect(readBlock).toContainText('Nothing queued right now.');

  // Hand off to Quick Capture: Sidekick closes and the capture composer takes focus.
  await dialog.getByRole('button', { name: 'Open Quick Capture' }).click();
  await expect(dialog).toHaveCount(0);
  const capture = page.getByRole('dialog', { name: 'Quick Capture' });
  await expect(capture).toBeVisible();
  await expect(capture.getByLabel('Capture task')).toBeFocused();
  await capture.getByLabel('Capture task').fill('From Sidekick');
  await capture.getByLabel('Capture task').press('Enter');
  await expect(capture.locator('.cap-row')).toHaveCount(5);
  await expect(capture.locator('.cap-row').filter({ hasText: 'From Sidekick' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(capture).toHaveCount(0);

  // Palette entry opens Sidekick; hand off to the Focus stage.
  await page.keyboard.press('Control+k');
  await expect(palette).toBeVisible();
  await query.fill('sidekick');
  const sidekickItem = palette.locator('.palette-item').filter({ hasText: 'Open Sidekick' });
  await expect(sidekickItem).toBeVisible();
  await query.press('Enter');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Open Focus' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('main', { name: 'Focus Sanctuary' })).toBeVisible();

  // Hand off to Tab Sessions from the Focus stage.
  await page.keyboard.press('s');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.sk-context')).toContainText('Plan · Focus Sanctuary');
  await dialog.getByRole('button', { name: 'Open Tab Sessions' }).click();
  await expect(dialog).toHaveCount(0);
  const sessionsDialog = page.getByRole('dialog', { name: 'Tab Sessions' });
  await expect(sessionsDialog).toBeVisible();
});
