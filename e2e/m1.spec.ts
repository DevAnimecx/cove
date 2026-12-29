import { readFile } from 'node:fs/promises';
import type { Locator, Page } from '@playwright/test';
import { test, expect, openCove } from './support';

interface StoredRoom {
  id: string;
  name: string;
  widgetVisibility: Record<string, boolean>;
  quickLinkGroupIds: string[];
  atmosphere: { preset: string; backgroundType: string; sceneIndex: number };
  sound: { soundMix: Record<string, number>; neuralMode: string };
}

interface StoredSettings {
  version: number;
  layoutMode: string;
  layoutDensity: string;
  activeRoomId: string;
  gridCols: number;
  preset: string;
  background: { type: string; curatedIndex: number };
  focus: { neuralMode: string; soundMix: Record<string, number> };
  rooms: StoredRoom[];
  widgets: {
    type: string;
    visible: boolean;
    colSpan?: number;
    rowSpan?: number;
    density?: string;
  }[];
}

async function readSettings(page: Page): Promise<StoredSettings> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cove:settings') || '{}'));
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

async function closeSettings(settings: Locator): Promise<void> {
  await settings.getByRole('button', { name: /Done/ }).click();
  await expect(settings).toHaveCount(0);
}

async function cardTitles(page: Page): Promise<string[]> {
  // The Focus card hides its header outside edit mode and renders its own
  // scenic artwork, so derive the title from the card body when needed.
  return page.locator('.bento-card').evaluateAll((cards) =>
    cards.map((card) => {
      const title = card.querySelector('.bento-title')?.textContent?.trim();
      if (title) return title;
      if (card.querySelector('.scenic-focus-card')) return 'Focus & Sound';
      return 'Unknown card';
    })
  );
}

test('Stillwater trims surrounding chrome and switches Rooms from the calm home', async ({ page }) => {
  await openCove(page);

  // Enter Stillwater by keyboard (5).
  await page.keyboard.press('5');
  const stillwater = page.locator('main.stage-stillwater');
  await expect(stillwater).toBeVisible();
  await expect(page.locator('.floating-corners')).toBeHidden();
  await expect(page.locator('.bottom-micro-bar')).toBeHidden();
  await expect(stillwater.locator('.sw-room-line')).toContainText('Plan · Stillwater');
  await expect(stillwater.locator('.sw-greeting')).toHaveText('Good morning.');
  await expect(stillwater.locator('.sw-time')).toHaveText('09:41');
  await expect(stillwater.locator('.sw-meridiem')).toHaveText('AM');
  await expect(stillwater.locator('.sw-date')).toContainText('March 20');
  await expect(page.getByRole('button', { name: 'Stillwater Home' })).toHaveClass(/active/);

  // `/` focuses the calm search stage and instant answers still work offline.
  await page.keyboard.press('/');
  const search = stillwater.locator('.search-pill input');
  await expect(search).toBeFocused();
  await search.fill('48 * 19.5');
  await expect(stillwater.locator('.sug-item.instant')).toContainText('936');
  await search.fill('');

  // Room rail switches context live while trimmed chrome stays hidden.
  const rail = stillwater.locator('.sw-room-rail');
  const readChip = rail.getByRole('button', { name: 'Read', exact: true });
  await readChip.click();
  await expect(stillwater.locator('.sw-room-line')).toContainText('Read · Stillwater');
  await expect(readChip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect(page.locator('.floating-corners')).toBeHidden();
  await expect.poll(async () => (await readSettings(page)).activeRoomId).toBe('room-read');

  // The Room's atmosphere survives a reload without circadian override.
  await page.reload();
  await expect(page.locator('main.stage-stillwater')).toBeVisible();
  await expect(page.locator('.stage-stillwater .sw-room-line')).toContainText('Read · Stillwater');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect(page.locator('.floating-corners')).toBeHidden();
  await expect(page.locator('.bottom-micro-bar')).toBeHidden();
  const saved = await readSettings(page);
  expect(saved.layoutMode).toBe('stillwater');
  expect(saved.activeRoomId).toBe('room-read');
  expect(saved.background.type).toBe('wallpaper');
  expect(saved.background.curatedIndex).toBe(7);

  // Managing Rooms from the rail opens Settings directly on the Rooms section.
  await page.locator('.sw-room-rail').getByRole('button', { name: 'Manage Rooms' }).click();
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
  await closeSettings(settings);
});

test('Rooms restore cards, Quick Access groups, atmosphere and sound as you cycle', async ({ page }) => {
  await openCove(page);

  // Plan is the default Room and preserves the classic dashboard.
  await expect(page.locator('.room-tab-name')).toHaveText('Plan');
  await expect
    .poll(() => cardTitles(page))
    .toEqual(['Quick Access', 'Focus & Sound', 'Tasks & Notes', 'Open Tabs', 'Read Later', 'Calm Feed']);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'cobalt');

  // R cycles Plan -> Read: three reading cards, the Calm Web group, harbor and calm sound.
  await page.keyboard.press('r');
  await expect(page.locator('.room-tab-name')).toHaveText('Read');
  await expect.poll(() => cardTitles(page)).toEqual(['Quick Access', 'Read Later', 'Calm Feed']);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  const readTabs = page.locator('.qa-groups .qa-tab');
  await expect(readTabs).toHaveCount(3);
  await expect(readTabs.filter({ hasText: 'Calm Web' })).toHaveCount(1);
  await expect(readTabs.filter({ hasText: 'Dev' })).toHaveCount(0);
  const quickAccess = page.locator('.qa-widget');
  await expect(quickAccess.getByText('Wikipedia', { exact: true })).toBeVisible();
  await expect(quickAccess.getByText('Hacker News', { exact: true })).toBeVisible();
  await expect(quickAccess.getByText('GitHub', { exact: true })).toHaveCount(0);
  await expect.poll(async () => (await readSettings(page)).activeRoomId).toBe('room-read');
  let saved = await readSettings(page);
  expect(saved.background).toMatchObject({ type: 'wallpaper', curatedIndex: 7 });
  expect(saved.focus.neuralMode).toBe('calm_read');
  expect(saved.focus.soundMix.rain).toBeCloseTo(0.22, 2);
  expect(saved.focus.soundMix.wind).toBeCloseTo(0.18, 2);

  // R again -> Write: planning cards, Work + Dev groups, nordic and creative sound.
  await page.keyboard.press('r');
  await expect(page.locator('.room-tab-name')).toHaveText('Write');
  await expect.poll(() => cardTitles(page)).toEqual(['Quick Access', 'Focus & Sound', 'Tasks & Notes']);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'nordic');
  const writeTabs = page.locator('.qa-groups .qa-tab');
  await expect(writeTabs.filter({ hasText: 'Dev' })).toHaveCount(1);
  await expect(writeTabs.filter({ hasText: 'Calm Web' })).toHaveCount(0);
  await expect(quickAccess.getByText('GitHub', { exact: true })).toBeVisible();
  await expect(quickAccess.getByText('Wikipedia', { exact: true })).toHaveCount(0);
  await expect.poll(async () => (await readSettings(page)).activeRoomId).toBe('room-write');
  saved = await readSettings(page);
  expect(saved.background).toMatchObject({ type: 'wallpaper', curatedIndex: 6 });
  expect(saved.focus.neuralMode).toBe('creative_flow');
  expect(saved.focus.soundMix.rain).toBeCloseTo(0.34, 2);
  expect(saved.focus.soundMix.cafe).toBeCloseTo(0.12, 2);

  // Back to Plan restores its cloud sky, six cards, full group set and silence.
  await page.keyboard.press('r');
  await expect(page.locator('.room-tab-name')).toHaveText('Plan');
  await expect
    .poll(() => cardTitles(page))
    .toEqual(['Quick Access', 'Focus & Sound', 'Tasks & Notes', 'Open Tabs', 'Read Later', 'Calm Feed']);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'cobalt');
  await expect(page.locator('.qa-groups .qa-tab')).toHaveCount(5);
  await expect.poll(async () => (await readSettings(page)).activeRoomId).toBe('room-plan');
  saved = await readSettings(page);
  expect(saved.background.type).toBe('cloud');
  expect(saved.focus.neuralMode).toBe('off');
  expect(Object.values(saved.focus.soundMix).every((level) => level === 0)).toBe(true);

  // Read keeps its own stored atmosphere after the round trip.
  await page.keyboard.press('r');
  await expect(page.locator('.room-tab-name')).toHaveText('Read');
  await expect.poll(() => cardTitles(page)).toEqual(['Quick Access', 'Read Later', 'Calm Feed']);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect.poll(async () => (await readSettings(page)).activeRoomId).toBe('room-read');
  saved = await readSettings(page);
  expect(saved.background).toMatchObject({ type: 'wallpaper', curatedIndex: 7 });
  expect(saved.focus.neuralMode).toBe('calm_read');
  expect(saved.focus.soundMix.rain).toBeCloseTo(0.22, 2);

  // The TopBar Room chip also cycles when more than one Room exists.
  await page.locator('.room-tab').click();
  await expect(page.locator('.room-tab-name')).toHaveText('Write');
  await expect.poll(() => cardTitles(page)).toEqual(['Quick Access', 'Focus & Sound', 'Tasks & Notes']);
});

test('Rooms can be created, renamed, tuned and removed without losing the last one', async ({ page }) => {
  test.setTimeout(90_000);
  await openCove(page);

  const settings = await openSettingsSection(page, 'Rooms');
  await expect(settings.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
  const cards = settings.locator('.room-card');
  await expect(cards).toHaveCount(3);
  await expect(settings.locator('.room-card.active')).toHaveAttribute('aria-label', 'Plan Room');

  // Starter Room summaries describe their stored look and sound honestly.
  const readCard = settings.locator('.room-card[aria-label="Read Room"]');
  await expect(readCard.locator('.room-summary').nth(0)).toContainText('harbor · Still Horizon');
  const readSound = readCard.locator('.room-summary').nth(1);
  await expect(readSound).toContainText('Calm Reading');
  await expect(readSound).toContainText('Rain 22%');
  await expect(readSound).toContainText('Pine Wind 18%');
  const writeCard = settings.locator('.room-card[aria-label="Write Room"]');
  await expect(writeCard.locator('.room-summary').nth(0)).toContainText('nordic · Kyoto Veranda');
  await expect(writeCard.locator('.room-summary').nth(1)).toContainText('Creative Flow');
  await expect(writeCard.locator('.room-summary').nth(1)).toContainText('Rain 34%');
  await expect(writeCard.locator('.room-summary').nth(1)).toContainText('Café 12%');

  // Tune the inactive Write Room: visibility and Quick Access groups are stored per Room.
  await writeCard.locator('summary').click();
  const weatherChip = writeCard.getByRole('button', { name: 'Weather', exact: true });
  await weatherChip.click();
  await expect(weatherChip).toHaveAttribute('aria-pressed', 'true');
  const calmWebChip = writeCard.getByRole('button', { name: 'Calm Web', exact: true });
  await calmWebChip.click();
  await expect(calmWebChip).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => {
      const stored = (await readSettings(page)).rooms.find((room) => room.id === 'room-write');
      return stored?.widgetVisibility.weather;
    })
    .toBe(true);
  await expect
    .poll(async () => {
      const stored = (await readSettings(page)).rooms.find((room) => room.id === 'room-write');
      return stored?.quickLinkGroupIds;
    })
    .toEqual(['grp-work', 'grp-dev', 'grp-reading']);

  // Create a new Room from the current setup (Plan).
  await settings.getByLabel('New Room name').fill('Studio');
  await settings.getByRole('button', { name: 'Create from current' }).click();
  await expect(cards).toHaveCount(4);
  const activeCard = settings.locator('.room-card.active');
  await expect(activeCard).toHaveAttribute('aria-label', 'Studio Room');
  await expect(activeCard.locator('.room-copy > span')).toContainText('6 visible cards');
  await expect(activeCard.locator('.room-copy > span')).toContainText('4 Quick Access groups');
  await expect(activeCard.locator('.room-summary').nth(0)).toContainText('cobalt · Cloud Orb');
  await expect(activeCard.locator('.room-summary').nth(1)).toContainText('Silent');

  // Rename the active Room.
  await activeCard.getByRole('button', { name: 'Rename Studio' }).click();
  const renameForm = activeCard.locator('.room-rename-form');
  await renameForm.locator('input').fill('Garden');
  await renameForm.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(settings.locator('.room-card.active')).toHaveAttribute('aria-label', 'Garden Room');
  await expect(settings.getByRole('button', { name: 'Rename Garden' })).toBeVisible();

  // Removing another Room asks for confirmation first.
  const readCardAgain = settings.locator('.room-card[aria-label="Read Room"]');
  await readCardAgain.getByRole('button', { name: 'Remove Read' }).click();
  const readConfirm = readCardAgain.locator('.room-confirm');
  await expect(readConfirm).toBeVisible();
  await readConfirm.getByRole('button', { name: 'Confirm remove' }).click();
  await expect(cards).toHaveCount(3);
  await expect(settings.locator('.room-card[aria-label="Read Room"]')).toHaveCount(0);
  await expect.poll(async () => (await readSettings(page)).rooms.length).toBe(3);

  // Removing the active Room falls back to the first remaining Room (Plan).
  await settings.locator('.room-card.active').getByRole('button', { name: 'Remove Garden' }).click();
  const gardenConfirm = settings.locator('.room-card.active .room-confirm');
  await expect(gardenConfirm).toContainText('first remaining Room');
  await gardenConfirm.getByRole('button', { name: 'Confirm remove' }).click();
  await expect(cards).toHaveCount(2);
  await expect(settings.locator('.room-card.active')).toHaveAttribute('aria-label', 'Plan Room');
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return [stored.activeRoomId, stored.preset, stored.background.type];
    })
    .toEqual(['room-plan', 'cobalt', 'cloud']);

  // A single remaining Room cannot be removed.
  const writeCardAgain = settings.locator('.room-card[aria-label="Write Room"]');
  await writeCardAgain.getByRole('button', { name: 'Remove Write' }).click();
  await writeCardAgain.locator('.room-confirm').getByRole('button', { name: 'Confirm remove' }).click();
  await expect(cards).toHaveCount(1);
  await expect(settings.locator('.room-card.active')).toHaveAttribute('aria-label', 'Plan Room');
  await expect(settings.getByRole('button', { name: 'Remove Plan' })).toBeDisabled();

  await closeSettings(settings);
  await expect(page.locator('.room-tab-name')).toHaveText('Plan');
  await expect.poll(() => cardTitles(page)).toHaveLength(6);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'cobalt');
});

test('Layout 2.0 persists density and card spans, with keyboard-accessible editing', async ({ page }) => {
  test.setTimeout(90_000);
  await openCove(page);
  const grid = page.locator('.bento-grid');
  const quick = page
    .locator('.bento-card')
    .filter({ has: page.locator('.bento-title', { hasText: 'Quick Access' }) });
  const notes = page
    .locator('.bento-card')
    .filter({ has: page.locator('.bento-title', { hasText: 'Tasks & Notes' }) });

  // Legacy size fallback: M = 2 columns, S = 1 column, one row tall, balanced air.
  await expect(grid).toHaveClass(/density-balanced/);
  await expect(grid).toHaveAttribute('style', /--cols: 4/);
  await expect(quick).toHaveAttribute('style', /--span: 2/);
  await expect(quick).toHaveAttribute('style', /--row-span: 1/);
  expect(await grid.evaluate((el) => getComputedStyle(el).columnGap)).toBe('16px');
  expect(await quick.evaluate((el) => getComputedStyle(el).paddingTop)).toBe('18px');

  // Global density plus per-card column span, row span and density in Settings -> Bento Layout.
  const settings = await openSettingsSection(page, 'Bento Layout');
  await settings
    .getByRole('group', { name: 'Global Bento density' })
    .getByRole('button', { name: 'Airy' })
    .click();
  const quickControls = settings.getByRole('group', { name: 'Quick Access Layout 2.0 controls' });
  await quickControls.getByRole('button', { name: 'Widen Quick Access' }).click();
  await quickControls.getByRole('button', { name: 'Heighten Quick Access' }).click();
  await quickControls
    .getByRole('group', { name: 'Quick Access density' })
    .getByRole('button', { name: 'Compact' })
    .click();
  await expect(quickControls.locator('.wm-step-readout')).toHaveText(['3', '2']);
  await closeSettings(settings);

  await expect(grid).toHaveClass(/density-airy/);
  await expect(quick).toHaveAttribute('style', /--span: 3/);
  await expect(quick).toHaveAttribute('style', /--row-span: 2/);
  await expect(quick).toHaveAttribute('style', /--card-pad: 13px 15px/);
  // Other cards inherit the global Airy density.
  await expect(notes).toHaveAttribute('style', /--card-pad: 24px 26px/);
  expect(await grid.evaluate((el) => getComputedStyle(el).columnGap)).toBe('22px');
  expect(await quick.evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('15px');
  expect(await notes.evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('26px');

  // The column span really widens the card in the CSS grid.
  const quickBox = await quick.boundingBox();
  const notesBox = await notes.boundingBox();
  expect(quickBox!.width).toBeGreaterThan(notesBox!.width * 2.2);
  expect(quickBox!.height).toBeGreaterThan(notesBox!.height);

  let saved = await readSettings(page);
  expect(saved.layoutDensity).toBe('airy');
  expect(saved.widgets.find((widget) => widget.type === 'quicklinks')).toMatchObject({
    colSpan: 3,
    rowSpan: 2,
    density: 'compact'
  });

  // Edit mode: density is a keyboard-operable segmented control in the floating dock.
  await page.getByRole('button', { name: 'Edit layout' }).click();
  const dock = page.getByRole('region', { name: 'Customize Bento Grid' });
  await expect(dock).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Grid customization controls' })).toBeVisible();
  await expect(quick.locator('.edit-tools')).toBeVisible();
  const compactDensity = dock
    .getByRole('group', { name: 'Grid density' })
    .getByRole('button', { name: 'Compact' });
  await compactDensity.focus();
  await page.keyboard.press('Enter');
  await expect(compactDensity).toHaveClass(/active/);
  await expect(compactDensity).toHaveAttribute('aria-pressed', 'true');
  await expect(grid).toHaveClass(/density-compact/);
  await expect
    .poll(() => grid.evaluate((el) => getComputedStyle(el).columnGap))
    .toBe('10px');
  // Quick Access keeps its Compact override; other cards now inherit Compact.
  await expect(notes).toHaveAttribute('style', /--card-pad: 13px 15px/);

  // Per-card span steppers are real buttons that work with the keyboard.
  const widen = quick.getByRole('button', { name: 'Widen Quick Access' });
  await expect(widen).toBeVisible();
  await widen.focus();
  await page.keyboard.press('Space');
  await expect(quick).toHaveAttribute('style', /--span: 4/);
  await expect(
    quick.getByRole('group', { name: 'Quick Access size: 4 columns wide, 2 rows tall' })
  ).toBeAttached();

  // Card visibility in the dock exposes aria-pressed and responds to Enter.
  const clockChip = dock.getByRole('button', { name: 'Clocks', exact: true });
  await expect(clockChip).toHaveAttribute('aria-pressed', 'false');
  await clockChip.focus();
  await page.keyboard.press('Enter');
  await expect(clockChip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.bento-card .bento-title', { hasText: 'Clock' })).toBeVisible();

  // Escape leaves edit mode.
  await page.keyboard.press('Escape');
  await expect(dock).toHaveCount(0);

  // Everything persists across reloads.
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(grid).toHaveClass(/density-compact/);
  await expect(quick).toHaveAttribute('style', /--span: 4/);
  await expect(quick).toHaveAttribute('style', /--row-span: 2/);
  await expect(quick).toHaveAttribute('style', /--card-pad: 13px 15px/);
  await expect(page.locator('.bento-card .bento-title', { hasText: 'Clock' })).toBeVisible();
  saved = await readSettings(page);
  expect(saved.layoutDensity).toBe('compact');
  expect(saved.gridCols).toBe(4);
  expect(saved.widgets.find((widget) => widget.type === 'quicklinks')).toMatchObject({
    colSpan: 4,
    rowSpan: 2,
    density: 'compact'
  });
  expect(saved.widgets.find((widget) => widget.type === 'clock')?.visible).toBe(true);
});

test('backup export and import round-trips Rooms and Layout 2.0 settings', async ({ page }) => {
  test.setTimeout(90_000);
  await openCove(page);

  // Configure a distinct workspace: Read Room with Airy global density.
  await page.keyboard.press('r');
  await expect(page.locator('.room-tab-name')).toHaveText('Read');
  const settings = await openSettingsSection(page, 'Bento Layout');
  await settings
    .getByRole('group', { name: 'Global Bento density' })
    .getByRole('button', { name: 'Airy' })
    .click();
  await settings.getByRole('button', { name: /Backup & Updates/ }).click();
  await expect(settings.getByRole('heading', { level: 1, name: 'Backup & Updates' })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    settings.getByRole('button', { name: /Export Full Backup/ }).click()
  ]);
  const filePath = await download.path();
  const backup = JSON.parse(await readFile(filePath, 'utf8'));
  expect(backup.app).toBe('Cove');
  expect(backup.version).toBe(8);
  expect(backup.settings.version).toBe(11);
  expect(backup.settings.activeRoomId).toBe('room-read');
  expect(backup.settings.layoutDensity).toBe('airy');
  expect(backup.settings.rooms).toHaveLength(3);
  expect(backup.settings.worlds).toHaveLength(5);
  const exportedRead = backup.settings.rooms.find((room: StoredRoom) => room.id === 'room-read');
  expect(exportedRead.name).toBe('Read');
  expect(exportedRead.atmosphere).toMatchObject({
    preset: 'harbor',
    backgroundType: 'wallpaper',
    sceneIndex: 7
  });
  expect(exportedRead.quickLinkGroupIds).toEqual(['grp-reading']);
  expect(exportedRead.widgetVisibility.quicklinks).toBe(true);
  expect(exportedRead.widgetVisibility.focus).toBe(false);
  expect(exportedRead.sound.neuralMode).toBe('calm_read');
  expect(exportedRead.sound.soundMix.rain).toBeCloseTo(0.22, 2);

  // Edit the portable backup: add an Archive Room, rename Write to Draft, switch to a 3-column Bento.
  backup.settings.rooms.push({ ...structuredClone(exportedRead), id: 'room-archive', name: 'Archive' });
  backup.settings.rooms.find((room: StoredRoom) => room.id === 'room-write').name = 'Draft';
  backup.settings.gridCols = 3;

  const fileInput = settings.locator('.drop-zone input[type="file"]');
  await fileInput.setInputFiles({
    name: 'cove-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup))
  });
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return [stored.rooms?.length, stored.gridCols];
    })
    .toEqual([4, 3]);

  // The imported workspace applies live and stays consistent with the active Room.
  await closeSettings(settings);
  await expect(page.locator('.room-tab-name')).toHaveText('Read');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect.poll(() => cardTitles(page)).toEqual(['Quick Access', 'Read Later', 'Calm Feed']);
  const grid = page.locator('.bento-grid');
  await expect(grid).toHaveClass(/density-airy/);
  await expect(grid).toHaveAttribute('style', /--cols: 3/);

  // The restored Rooms appear in Settings -> Rooms.
  const roomsSettings = await openSettingsSection(page, 'Rooms');
  await expect(roomsSettings.locator('.room-card')).toHaveCount(4);
  await expect(roomsSettings.locator('.room-card[aria-label="Archive Room"]')).toBeVisible();
  await expect(roomsSettings.locator('.room-card[aria-label="Draft Room"]')).toBeVisible();
  await expect(roomsSettings.locator('.room-card.active')).toHaveAttribute('aria-label', 'Read Room');
  await closeSettings(roomsSettings);

  // Imported Rooms and Layout 2.0 state survive a reload.
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('.room-tab-name')).toHaveText('Read');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  const restored = await readSettings(page);
  expect(restored.rooms.map((room) => room.name)).toEqual(['Plan', 'Read', 'Draft', 'Archive']);
  expect(restored.activeRoomId).toBe('room-read');
  expect(restored.gridCols).toBe(3);
  expect(restored.layoutDensity).toBe('airy');
  expect(restored.background).toMatchObject({ type: 'wallpaper', curatedIndex: 7 });
});
