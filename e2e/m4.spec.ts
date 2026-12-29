import type { Page } from '@playwright/test';
import { test, expect, openCove, FIXED_NOW, openDockTools, openDockTool } from './support';

interface StoredCapture {
  id: string;
  kind: 'task' | 'note' | 'link';
  text: string;
  url?: string;
  done?: boolean;
  createdAt: number;
}

async function readStoredCaptures(page: Page): Promise<StoredCapture[]> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cove:captures') || '[]'));
}

async function readStoredNotes(
  page: Page
): Promise<{ id: string; title: string; content: string; pinned: boolean }[]> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cove:notes') || '[]'));
}

async function readStoredReadLater(
  page: Page
): Promise<{ title: string; url: string; domain: string; note?: string }[]> {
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

test('quick capture is lazy, captures tasks, notes, and links, and converts them locally', async ({
  page,
  network
}) => {
  await openCove(page);
  expect(
    network.requestedPaths.some((path) => path.includes('/assets/QuickCaptureModal-')),
    'QuickCaptureModal must not load on first paint'
  ).toBe(false);

  await page.keyboard.press('c');
  const dialog = page.getByRole('dialog', { name: 'Quick Capture' });
  await expect(dialog).toBeVisible();
  expect(
    network.requestedPaths.some((path) => path.includes('/assets/QuickCaptureModal-')),
    'opening Quick Capture should lazy-load its chunk'
  ).toBe(true);

  const input = dialog.getByLabel('Capture task');
  await expect(input).toBeFocused();
  await expect(dialog.locator('.cap-empty')).toContainText('Nothing captured yet');

  // Tasks capture on Enter without a network request and persist locally.
  await input.fill('Review tide-pool notes');
  await input.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Task captured.');
  await expect(dialog.locator('.cap-row')).toHaveCount(1);
  await expect(dialog.locator('.cap-row')).toContainText('Review tide-pool notes');
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(dialog.locator('.count-pill')).toHaveText('1');

  // Notes use the selected kind chip.
  await dialog.getByRole('button', { name: 'Note', exact: true }).click();
  const noteInput = dialog.getByLabel('Capture note');
  await expect(noteInput).toBeFocused();
  await noteInput.fill('Kelp canopy doubled in three seasons');
  await dialog.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.locator('.cove-toast')).toContainText('Note captured.');
  await expect(noteInput).toHaveValue('');

  // Links reject unsafe schemes and stay in the composer for correction.
  await dialog.getByRole('button', { name: 'Link', exact: true }).click();
  const linkInput = dialog.getByLabel('Capture link');
  await linkInput.fill('javascript:alert(1)');
  await linkInput.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Enter a valid http(s) link to capture.');
  await expect(linkInput).toHaveValue('javascript:alert(1)');
  await expect(dialog.locator('.cap-row')).toHaveCount(2);

  await linkInput.fill('Harbor story https://feeds.arstechnica.com/story');
  await linkInput.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Link captured for later.');
  await expect(linkInput).toHaveValue('');
  await expect(dialog.locator('.cap-row')).toHaveCount(3);
  const linkRow = dialog.locator('.cap-row').filter({ hasText: 'Harbor story' });
  await expect(linkRow.locator('a.cap-link')).toHaveAttribute(
    'href',
    'https://feeds.arstechnica.com/story'
  );
  await expect(linkRow.locator('.cap-meta')).toContainText('feeds.arstechnica.com');

  const stored = await readStoredCaptures(page);
  expect(stored.map((c) => c.kind)).toEqual(['link', 'note', 'task']);
  expect(stored[0]).toMatchObject({
    kind: 'link',
    text: 'Harbor story',
    url: 'https://feeds.arstechnica.com/story'
  });
  expect(stored[0].createdAt).toBe(FIXED_NOW.getTime());
  expect(stored[1]).toMatchObject({ kind: 'note', text: 'Kelp canopy doubled in three seasons' });
  expect(stored[2]).toMatchObject({ kind: 'task', text: 'Review tide-pool notes' });

  // A captured task lands as a markdown checklist line in the pinned note.
  await dialog
    .getByRole('button', { name: 'Add task to Notes: Review tide-pool notes' })
    .click();
  await expect(page.locator('.cove-toast')).toContainText('Task added to your pinned note.');
  await expect(dialog.locator('.cap-row')).toHaveCount(2);
  const afterTask = await readStoredNotes(page);
  expect(afterTask.find((n) => n.id === 'note-today')?.content).toBe('- [ ] Review tide-pool notes');

  // A captured note becomes its own local note with a bounded title.
  await dialog
    .getByRole('button', { name: 'Save as note: Kelp canopy doubled in three seasons' })
    .click();
  await expect(page.locator('.cove-toast')).toContainText('Capture saved as a local note.');
  const afterNote = await readStoredNotes(page);
  expect(afterNote[0]).toMatchObject({
    title: 'Kelp canopy doubled in three seasons',
    content: 'Kelp canopy doubled in three seasons',
    pinned: false
  });
  await expect(dialog.locator('.cap-row')).toHaveCount(1);

  // A captured link moves to the Read Later queue with its label preserved.
  await dialog.getByRole('button', { name: 'Send link to Read Later: Harbor story' }).click();
  await expect(page.locator('.cove-toast')).toContainText('Saved');
  await expect(dialog.locator('.cap-empty')).toContainText('Nothing captured yet');
  const readLater = await readStoredReadLater(page);
  expect(readLater).toHaveLength(1);
  expect(readLater[0]).toMatchObject({
    title: 'Harbor story',
    url: 'https://feeds.arstechnica.com/story',
    domain: 'feeds.arstechnica.com'
  });
  expect(await readStoredCaptures(page)).toEqual([]);
});

test('inbox lifecycle, focus trap, focus return, and reload persistence', async ({ page }) => {
  await openCove(page);
  const toolsButton = page.getByRole('button', { name: 'Tools', exact: true });
  const dockButton = await openDockTool(page, 'Quick Capture');
  await expect(dockButton).toHaveAttribute('data-tip', 'Quick Capture · C');
  await dockButton.click();

  const dialog = page.getByRole('dialog', { name: 'Quick Capture' });
  await expect(dialog).toBeVisible();
  const input = dialog.getByLabel('Capture task');
  await expect(input).toBeFocused();

  // Capture two tasks; the Tools trigger advertises the local inbox count.
  await input.fill('First task');
  await input.press('Enter');
  await input.fill('Second task');
  await input.press('Enter');
  await expect(dialog.locator('.cap-row')).toHaveCount(2);
  await expect(toolsButton.locator('.live-dot')).toBeVisible();

  // Completing a task moves it to Done; clearing done removes only finished items.
  const firstRow = dialog.locator('.cap-row').filter({ hasText: 'First task' });
  await firstRow.getByRole('checkbox', { name: 'Mark task done: First task' }).click();
  await expect(dialog.locator('.done-head')).toHaveText('Done');
  await expect(dialog.locator('.cap-row.done')).toContainText('First task');
  await expect(dialog.locator('.cap-row.done input[type="checkbox"]')).toBeChecked();
  await expect(dialog.getByRole('button', { name: 'Clear done (1)' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Clear done (1)' }).click();
  await expect(dialog.locator('.cap-row.done')).toHaveCount(0);
  await expect(dialog.locator('.cap-row')).toHaveCount(1);
  await expect(dialog.locator('.cap-row')).toContainText('Second task');
  expect((await readStoredCaptures(page)).map((c) => c.text)).toEqual(['Second task']);

  // Deleting the last capture returns to the empty state.
  await dialog.getByRole('button', { name: 'Delete capture: Second task' }).click();
  await expect(dialog.locator('.cap-empty')).toContainText('Nothing captured yet');

  await input.fill('Third task');
  await input.press('Enter');
  await expect(dialog.locator('.cap-row')).toHaveCount(1);

  // Focus wraps inside the dialog.
  const closeBtn = dialog.getByRole('button', { name: 'Close Quick Capture' });
  await closeBtn.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(
    dialog.getByRole('button', { name: 'Delete capture: Third task' })
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(closeBtn).toBeFocused();

  // Escape closes the sheet and returns focus to the dock trigger.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(toolsButton).toBeFocused();

  // The Tools panel advertises the updated local inbox count.
  const toolsPanel = await openDockTools(page);
  await expect(
    toolsPanel.getByRole('button', { name: 'Quick Capture', exact: true })
  ).toHaveAttribute('data-tip', 'Quick Capture · 1 in inbox (C)');
  await page.keyboard.press('Escape');
  await expect(toolsPanel).toHaveCount(0);
  await expect(toolsButton).toBeFocused();

  // Captures survive a reload because they live in local storage.
  expect((await readStoredCaptures(page)).map((c) => c.text)).toEqual(['Third task']);
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  expect((await readStoredCaptures(page)).map((c) => c.text)).toEqual(['Third task']);
  const reloadedButton = await openDockTool(page, 'Quick Capture');
  await expect(reloadedButton).toHaveAttribute('data-tip', 'Quick Capture · 1 in inbox (C)');
  await reloadedButton.click();
  const reopened = page.getByRole('dialog', { name: 'Quick Capture' });
  await expect(reopened.locator('.cap-row')).toContainText('Third task');
});

test('command palette captures tasks and labelled links without opening the sheet', async ({
  page
}) => {
  await openCove(page);

  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Command Palette' });
  await expect(palette).toBeVisible();
  const query = palette.locator('input').first();
  await query.fill('todo: Water the plants');
  const todoItem = palette.locator('.palette-item').filter({ hasText: 'Capture task: "Water the plants"' });
  await expect(todoItem).toBeVisible();
  await query.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Task captured.');
  await expect(palette).toHaveCount(0);

  await page.keyboard.press('Control+k');
  await expect(palette).toBeVisible();
  await query.fill('link: Quiet article https://example.com/quiet');
  const linkItem = palette.locator('.palette-item').filter({ hasText: 'Capture link: "Quiet article"' });
  await expect(linkItem).toBeVisible();
  await query.press('Enter');
  await expect(page.locator('.cove-toast')).toContainText('Link captured for later.');

  const stored = await readStoredCaptures(page);
  expect(stored).toHaveLength(2);
  expect(stored[0]).toMatchObject({
    kind: 'link',
    text: 'Quiet article',
    url: 'https://example.com/quiet'
  });
  expect(stored[1]).toMatchObject({ kind: 'task', text: 'Water the plants' });

  // The palette entry opens the full inbox for follow-up actions.
  await page.keyboard.press('Control+k');
  await query.fill('quick capture');
  await expect(
    palette.locator('.palette-item').filter({ hasText: 'Open Quick Capture Inbox' })
  ).toBeVisible();
  await query.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Quick Capture' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.cap-row')).toHaveCount(2);
});
