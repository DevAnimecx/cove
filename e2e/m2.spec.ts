import { readFile } from 'node:fs/promises';
import type { Locator, Page } from '@playwright/test';
import { test, expect, openCove, clickDockTool, openDockTool } from './support';

interface StoredWorld {
  id: string;
  name: string;
  subtitle: string;
  builtIn: boolean;
  preset: string;
  background: Record<string, unknown>;
  [key: string]: unknown;
}

interface StoredSettings {
  version: number;
  theme: string;
  preset: string;
  activeRoomId: string;
  background: {
    type: string;
    solidColor: string;
    gradientId: string;
    curatedIndex: number;
    fit: string;
    dim: number;
    blur: number;
    brightness: number;
    contrast: number;
    vignette: number;
    autoBrightness: boolean;
    chameleonAccent: boolean;
  };
  rooms: {
    id: string;
    atmosphere: {
      preset: string;
      backgroundType: string;
      sceneIndex: number;
      gradientId: string;
    };
  }[];
  worlds: StoredWorld[];
}

const WORLD_BACKGROUND_KEYS = [
  'autoBrightness',
  'blur',
  'brightness',
  'chameleonAccent',
  'contrast',
  'curatedIndex',
  'dim',
  'fit',
  'gradientId',
  'solidColor',
  'type',
  'vignette'
];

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

test('Worlds apply bundled scenes and optics and capture into the active Room', async ({ page }) => {
  test.setTimeout(90_000);
  await openCove(page);

  const settings = await openSettingsSection(page, 'Atelier & Worlds');
  await expect(settings.getByRole('heading', { level: 1, name: 'Atelier & Worlds' })).toBeVisible();
  const studio = settings.locator('.world-studio-card');
  const worldCards = studio.locator('.world-card');
  await expect(worldCards).toHaveCount(5);
  await expect(studio.locator('.room-count-pill')).toHaveText('0 / 12 custom');

  // The default live look equals Cloud Sanctuary; starter Worlds are read-only.
  const cloud = studio.locator('.world-card[aria-label="Cloud Sanctuary World"]');
  await expect(cloud).toHaveClass(/live/);
  await expect(cloud.getByText('Live', { exact: true })).toBeVisible();
  await expect(cloud.locator('.world-apply')).toHaveAttribute('aria-pressed', 'true');
  await expect(cloud.getByRole('button')).toHaveCount(1);
  await expect(studio.locator('.world-actions')).toHaveCount(0);

  // Apply Still Horizon: harbor preset, bundled pastel-horizon scene and optics,
  // captured into the active Plan Room.
  await studio.locator('.world-card[aria-label="Still Horizon World"] .world-apply').click();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect(studio.locator('.world-card[aria-label="Still Horizon World"]')).toHaveClass(/live/);
  await expect(cloud).not.toHaveClass(/live/);
  await expect(page.locator('.cove-toast')).toContainText('World applied: Still Horizon');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /pastel-horizon\.jpg/);
  await expect(page.locator('.cloud-sky-canvas')).toHaveCount(0);
  let saved = await readSettings(page);
  expect(saved.preset).toBe('harbor');
  expect(saved.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 7,
    gradientId: 'pastel-horizon',
    chameleonAccent: true,
    autoBrightness: true,
    dim: 0.18,
    blur: 0,
    brightness: 1,
    contrast: 1.02,
    vignette: 0.16,
    fit: 'cover'
  });
  expect(saved.rooms.find((room) => room.id === 'room-plan')?.atmosphere).toMatchObject({
    preset: 'harbor',
    backgroundType: 'wallpaper',
    sceneIndex: 7,
    gradientId: 'pastel-horizon'
  });

  // Save the live look as a custom World.
  await studio.locator('#new-world-name').fill('Morning Study');
  await studio.getByRole('button', { name: 'Save Current Look' }).click();
  await expect(worldCards).toHaveCount(6);
  const customCard = studio.locator('.world-card[aria-label="Morning Study World"]');
  await expect(customCard).toBeVisible();
  await expect(customCard.locator('.world-meta')).toContainText(
    'Custom World · harbor · Still Horizon'
  );
  await expect(studio.locator('.room-count-pill')).toHaveText('1 / 12 custom');
  await expect(page.locator('.cove-toast')).toContainText('Saved World "Morning Study"');
  await expect(studio.locator('#new-world-name')).toHaveValue('');
  saved = await readSettings(page);
  let custom = saved.worlds.find((world) => world.name === 'Morning Study');
  expect(custom?.builtIn).toBe(false);
  expect(custom?.preset).toBe('harbor');
  expect(Object.keys(custom!.background).sort()).toEqual(WORLD_BACKGROUND_KEYS);
  expect(custom?.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 7,
    gradientId: 'pastel-horizon',
    dim: 0.18,
    chameleonAccent: true
  });

  // Duplicate and reserved starter names are refused case-insensitively.
  await studio.locator('#new-world-name').fill('  Cloud   Sanctuary ');
  await studio.getByRole('button', { name: 'Save Current Look' }).click();
  await expect(page.locator('.cove-toast')).toContainText(
    'A World named "Cloud Sanctuary" already exists.'
  );
  await expect(worldCards).toHaveCount(6);

  // Rename the custom World.
  await customCard.getByRole('button', { name: 'Rename Morning Study World' }).click();
  const renameForm = customCard.locator('.world-rename-form');
  await renameForm.getByLabel('Rename Morning Study World').fill('Evening Harbor');
  await renameForm.getByRole('button', { name: 'Save', exact: true }).click();
  const renamed = studio.locator('.world-card[aria-label="Evening Harbor World"]');
  await expect(renamed).toBeVisible();
  await expect(page.locator('.cove-toast')).toContainText('Renamed World to Evening Harbor');
  await expect(worldCards).toHaveCount(6);

  // Recapture from another live World updates the stored scene and optics.
  await studio.locator('.world-card[aria-label="Aurora Fjord World"] .world-apply').click();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'dusk');
  await expect(studio.locator('.world-card[aria-label="Aurora Fjord World"]')).toHaveClass(/live/);
  await renamed.getByRole('button', { name: 'Update from current: Evening Harbor World' }).click();
  await expect(page.locator('.cove-toast')).toContainText(
    'Updated World "Evening Harbor" from the live look.'
  );
  await expect(renamed.locator('.world-subtitle')).toContainText(
    'Recaptured locally · Aurora Fjord'
  );
  saved = await readSettings(page);
  custom = saved.worlds.find((world) => world.name === 'Evening Harbor');
  expect(custom?.preset).toBe('dusk');
  expect(custom?.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 5,
    gradientId: 'midnight-fjord',
    dim: 0.3,
    blur: 0,
    brightness: 0.92,
    contrast: 1.04,
    vignette: 0.3,
    autoBrightness: true,
    chameleonAccent: true
  });

  // Removing a custom World requires confirmation; Keep World cancels first.
  await renamed.getByRole('button', { name: 'Remove Evening Harbor World' }).click();
  const confirmBox = renamed.locator('.world-confirm');
  await expect(confirmBox).toContainText('from this device?');
  await confirmBox.getByRole('button', { name: 'Keep World' }).click();
  await expect(renamed.locator('.world-confirm')).toHaveCount(0);
  await expect(worldCards).toHaveCount(6);
  await renamed.getByRole('button', { name: 'Remove Evening Harbor World' }).click();
  await renamed.locator('.world-confirm').getByRole('button', { name: 'Confirm remove' }).click();
  await expect(worldCards).toHaveCount(5);
  await expect(studio.locator('.world-card[aria-label="Evening Harbor World"]')).toHaveCount(0);
  await expect(studio.locator('.room-count-pill')).toHaveText('0 / 12 custom');
  await expect(page.locator('.cove-toast')).toContainText('Removed World "Evening Harbor"');

  // The applied look and Plan Room capture survive a reload.
  await closeSettings(settings);
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'dusk');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /midnight-fjord\.jpg/);
  saved = await readSettings(page);
  expect(saved.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 5,
    brightness: 0.92,
    dim: 0.3,
    chameleonAccent: true
  });
  expect(saved.worlds).toHaveLength(5);
  const afterReload = await openSettingsSection(page, 'Atelier & Worlds');
  await expect(afterReload.locator('.world-card[aria-label="Aurora Fjord World"]')).toHaveClass(/live/);
  await expect(afterReload.locator('.world-studio-card .world-card')).toHaveCount(5);
});

test('Worlds refuse local uploads and enforce the 12-custom limit', async ({ page }) => {
  test.setTimeout(90_000);
  await openCove(page);

  const settings = await openSettingsSection(page, 'Atelier & Worlds');
  const studio = settings.locator('.world-studio-card');
  const worldCards = studio.locator('.world-card');
  await expect(worldCards).toHaveCount(5);

  // Switching the live backdrop to a local upload makes capture refuse honestly.
  await settings.getByRole('button', { name: 'Custom Image', exact: true }).click();
  await expect.poll(async () => (await readSettings(page)).background.type).toBe('local');
  await studio.locator('#new-world-name').fill('Local Photo');
  await studio.getByRole('button', { name: 'Save Current Look' }).click();
  await expect(page.locator('.cove-toast')).toContainText(
    'Worlds store bundled scenes & optics. Choose Cloud Sky, 4K Scene, Gradient or Solid to capture.'
  );
  await expect(worldCards).toHaveCount(5);
  await expect(studio.locator('#new-world-name')).toHaveValue('Local Photo');

  // Cloud Sky can be captured; recapturing from a local upload is refused and
  // leaves the stored custom World untouched.
  await settings.getByRole('button', { name: 'Cloud Sky', exact: true }).click();
  await expect.poll(async () => (await readSettings(page)).background.type).toBe('cloud');
  await studio.getByRole('button', { name: 'Save Current Look' }).click();
  await expect(worldCards).toHaveCount(6);
  const customCard = studio.locator('.world-card[aria-label="Local Photo World"]');
  await expect(customCard.locator('.world-meta')).toContainText(
    'Custom World · cobalt · Cloud Orb'
  );
  await settings.getByRole('button', { name: 'Custom Image', exact: true }).click();
  await expect.poll(async () => (await readSettings(page)).background.type).toBe('local');
  await customCard.getByRole('button', { name: 'Update from current: Local Photo World' }).click();
  await expect(page.locator('.cove-toast')).toContainText('Worlds store bundled scenes & optics.');
  const storedAfterRefusal = (await readSettings(page)).worlds.find(
    (world) => world.name === 'Local Photo'
  );
  expect(storedAfterRefusal?.background.type).toBe('cloud');

  // Return to Cloud Sky and seed 11 more custom Worlds to reach the 12-World cap.
  await settings.getByRole('button', { name: 'Cloud Sky', exact: true }).click();
  await expect.poll(async () => (await readSettings(page)).background.type).toBe('cloud');
  await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('cove:settings') || '{}');
    const base = stored.worlds.find((world: { builtIn: boolean }) => !world.builtIn);
    for (let i = 1; i <= 11; i += 1) {
      const suffix = String(i).padStart(2, '0');
      stored.worlds.push({
        ...JSON.parse(JSON.stringify(base)),
        id: `world-limit-${suffix}`,
        name: `Limit World ${suffix}`,
        subtitle: 'Captured locally · Cloud Orb'
      });
    }
    localStorage.setItem('cove:settings', JSON.stringify(stored));
  });
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();

  const reopened = await openSettingsSection(page, 'Atelier & Worlds');
  const studioAgain = reopened.locator('.world-studio-card');
  await expect(studioAgain.locator('.world-card')).toHaveCount(17);
  await expect(studioAgain.locator('.room-count-pill')).toHaveText('12 / 12 custom');
  await studioAgain.locator('#new-world-name').fill('Thirteenth Look');
  await expect(studioAgain.getByRole('button', { name: 'Save Current Look' })).toBeDisabled();

  // Studio Gallery shows the same cap and disables its inline save.
  await closeSettings(reopened);
  await clickDockTool(page, 'Studio Gallery');
  const sheet = page.getByRole('dialog', { name: '4K Atmospheric Scenes and Gallery' });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.gallery-count')).toHaveText('12 / 12 custom');
  await expect(sheet.locator('.world-chip')).toHaveCount(17);
  await sheet.getByLabel('Name this World from the current look').fill('Gallery Thirteenth');
  await expect(sheet.getByRole('button', { name: 'Save World' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);

  // Removing one custom World frees a slot and the Settings save form re-enables.
  const capped = await openSettingsSection(page, 'Atelier & Worlds');
  const extra = capped.locator('.world-card[aria-label="Limit World 11 World"]');
  await extra.getByRole('button', { name: 'Remove Limit World 11 World' }).click();
  await extra.locator('.world-confirm').getByRole('button', { name: 'Confirm remove' }).click();
  await expect(capped.locator('.world-studio-card .world-card')).toHaveCount(16);
  await expect(capped.locator('.world-studio-card .room-count-pill')).toHaveText('11 / 12 custom');
  await capped.locator('#new-world-name').fill('Thirteenth Look');
  const saveButton = capped.getByRole('button', { name: 'Save Current Look' });
  await expect(saveButton).toBeEnabled();
  await saveButton.click();
  await expect(capped.locator('.world-studio-card .world-card')).toHaveCount(17);
  await expect(capped.locator('.world-studio-card .room-count-pill')).toHaveText('12 / 12 custom');
  await expect(capped.locator('.world-card[aria-label="Thirteenth Look World"]')).toBeVisible();
});

test('Studio Gallery lazy-loads Worlds, 4K scenes and optics, and routes to Full Studio', async ({
  page,
  network
}) => {
  test.setTimeout(90_000);
  await openCove(page);

  // The lazy sheet is not part of the initial shell.
  expect(network.requestedPaths.some((path) => path.includes('/assets/StudioGallery-'))).toBe(false);
  await expect(page.locator('.gallery-sheet')).toHaveCount(0);

  await clickDockTool(page, 'Studio Gallery');
  const sheet = page.getByRole('dialog', { name: '4K Atmospheric Scenes and Gallery' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toBeFocused();
  expect(network.requestedPaths.some((path) => path.includes('/assets/StudioGallery-'))).toBe(true);
  await expect(sheet.locator('.gallery-grid .scene-card')).toHaveCount(8);
  // The default Cloud Sky look is not a 4K scene, so no scene card is selected until applied.
  await expect(sheet.locator('.scene-card.selected')).toHaveCount(0);
  await expect(sheet.locator('.gallery-scene-head')).toContainText('Sheltered Cove');
  await expect(sheet.locator('.gallery-count')).toHaveText('0 / 12 custom');

  // Applying a World from the Gallery updates the live stage and keeps it open.
  const stillChip = sheet.locator('.world-chip').filter({ hasText: 'Still Horizon' });
  await stillChip.click();
  await expect(stillChip).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.locator('.world-chip[aria-pressed="true"]')).toHaveCount(1);
  await expect(sheet.locator('.scene-card.selected img')).toHaveAttribute('alt', 'Still Horizon');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /pastel-horizon\.jpg/);
  await expect(sheet).toBeVisible();
  let saved = await readSettings(page);
  expect(saved.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 7,
    dim: 0.18,
    autoBrightness: true,
    chameleonAccent: true
  });
  expect(saved.rooms.find((room) => room.id === 'room-plan')?.atmosphere).toMatchObject({
    preset: 'harbor',
    backgroundType: 'wallpaper',
    sceneIndex: 7
  });

  // Save a custom World inline from the Gallery.
  await sheet.getByLabel('Name this World from the current look').fill('Gallery Glow');
  await sheet.getByRole('button', { name: 'Save World' }).click();
  await expect(sheet.locator('.world-chip')).toHaveCount(6);
  await expect(sheet.locator('.world-chip').filter({ hasText: 'Gallery Glow' })).toBeVisible();
  await expect(sheet.locator('.gallery-count')).toHaveText('1 / 12 custom');
  await expect(sheet.getByLabel('Name this World from the current look')).toHaveValue('');
  saved = await readSettings(page);
  const glow = saved.worlds.find((world) => world.name === 'Gallery Glow');
  expect(glow?.builtIn).toBe(false);
  expect(glow?.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 7,
    gradientId: 'pastel-horizon',
    chameleonAccent: true
  });

  // Pick a bundled local 4K scene; the custom World chip is no longer live.
  const alpine = sheet.locator('.scene-card').filter({ has: page.locator('img[alt="Alpine Mist"]') });
  await alpine.click();
  await expect(alpine).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.locator('.scene-card[aria-pressed="true"]')).toHaveCount(1);
  await expect(sheet.locator('.scene-card.selected img')).toHaveAttribute('alt', 'Alpine Mist');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /alpine-mist\.jpg/);
  await expect(sheet.locator('.world-chip[aria-pressed="true"]')).toHaveCount(0);
  await expect
    .poll(async () => (await readSettings(page)).background)
    .toMatchObject({ type: 'wallpaper', curatedIndex: 0, gradientId: 'alpine-mist' });

  // Optics sliders and toggles write through to the live backdrop.
  const sliders = sheet.locator('.atmo-sliders input[type="range"]');
  await expect(sliders).toHaveCount(3);
  await sliders.nth(0).evaluate((el) => {
    const input = el as HTMLInputElement;
    input.value = '1.2';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(sheet.locator('.atmo-sliders')).toContainText('Brightness 120%');
  await sliders.nth(2).evaluate((el) => {
    const input = el as HTMLInputElement;
    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(sheet.locator('.atmo-sliders')).toContainText('Backdrop Blur 8px');
  await sheet.getByRole('button', { name: 'Auto-Brightness Adapt' }).click();
  await expect(sheet.getByRole('button', { name: 'Auto-Brightness Adapt' })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  await sheet.getByRole('button', { name: 'Chameleon Accent' }).click();
  await expect(sheet.getByRole('button', { name: 'Chameleon Accent' })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  await expect
    .poll(async () => {
      const bg = (await readSettings(page)).background;
      return [bg.brightness, bg.blur, bg.autoBrightness, bg.chameleonAccent];
    })
    .toEqual([1.2, 8, false, false]);
  await expect(page.locator('.bg-atmosphere')).toHaveAttribute('style', /blur\(8px\)/);

  await sheet.getByRole('button', { name: 'Frosted Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect.poll(async () => (await readSettings(page)).theme).toBe('light');

  // Full Studio closes the sheet and opens Settings directly on Atelier & Worlds.
  await sheet.getByRole('button', { name: 'Full Studio' }).click();
  await expect(sheet).toHaveCount(0);
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole('heading', { level: 1, name: 'Atelier & Worlds' })).toBeVisible();
  await expect(settings.locator('.world-card[aria-label="Gallery Glow World"]')).toBeVisible();
  await settings.getByRole('button', { name: /Done/ }).click();
  await expect(settings).toHaveCount(0);

  // Reopen from the dock Tools panel; Escape closes the sheet and restores focus to the trigger.
  const toolsButton = page.getByRole('button', { name: 'Tools', exact: true });
  const sideDockGallery = await openDockTool(page, 'Studio Gallery');
  await sideDockGallery.click();
  await expect(page.getByRole('dialog', { name: '4K Atmospheric Scenes and Gallery' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.gallery-sheet')).toHaveCount(0);
  await expect(toolsButton).toBeFocused();

  // Everything persisted across a reload.
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'harbor');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /alpine-mist\.jpg/);
  saved = await readSettings(page);
  expect(saved.theme).toBe('light');
  expect(saved.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 0,
    brightness: 1.2,
    blur: 8,
    autoBrightness: false,
    chameleonAccent: false
  });
  expect(saved.worlds.some((world) => world.name === 'Gallery Glow')).toBe(true);

  // Palette commands apply custom Worlds and open the Studio Gallery.
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Command Palette' });
  await expect(palette).toBeVisible();
  await page.keyboard.type('Gallery Glow');
  const worldOption = palette.getByRole('option').filter({ hasText: 'Apply World: Gallery Glow' });
  await expect(worldOption).toBeVisible();
  await worldOption.click();
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /pastel-horizon\.jpg/);
  await expect(page.locator('.cove-toast')).toContainText('World applied: Gallery Glow');
  await expect.poll(async () => (await readSettings(page)).background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 7,
    brightness: 1,
    blur: 0,
    autoBrightness: true,
    chameleonAccent: true
  });

  await page.keyboard.press('Control+k');
  await expect(palette).toBeVisible();
  await page.keyboard.type('Studio Gallery');
  const galleryOption = palette
    .getByRole('option')
    .filter({ hasText: 'Open Studio Gallery (Worlds & 4K Scenes)' });
  await expect(galleryOption).toBeVisible();
  await galleryOption.click();
  await expect(page.locator('.gallery-sheet')).toBeVisible();
  // Gallery Glow captured Still Horizon's look, so both Worlds match the live look.
  await expect(page.locator('.gallery-sheet .world-chip[aria-pressed="true"]')).toHaveCount(2);
  await expect(
    page.locator('.gallery-sheet .world-chip').filter({ hasText: 'Gallery Glow' })
  ).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.gallery-sheet')).toHaveCount(0);
});

test('backup export and import round-trips custom Worlds and drops unknown fields', async ({
  page
}) => {
  test.setTimeout(90_000);
  await openCove(page);

  const settings = await openSettingsSection(page, 'Atelier & Worlds');
  await settings.locator('.world-card[aria-label="Aurora Fjord World"] .world-apply').click();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'dusk');
  const studio = settings.locator('.world-studio-card');
  await studio.locator('#new-world-name').fill('Backup Glow');
  await studio.getByRole('button', { name: 'Save Current Look' }).click();
  await expect(studio.locator('.world-card[aria-label="Backup Glow World"]')).toBeVisible();
  await expect(studio.locator('.room-count-pill')).toHaveText('1 / 12 custom');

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
  expect(backup.settings.preset).toBe('dusk');
  expect(backup.settings.worlds).toHaveLength(6);
  const exported = backup.settings.worlds.find(
    (world: StoredWorld) => world.name === 'Backup Glow'
  );
  expect(exported.builtIn).toBe(false);
  expect(exported.preset).toBe('dusk');
  expect(Object.keys(exported).sort()).toEqual([
    'background',
    'builtIn',
    'id',
    'name',
    'preset',
    'subtitle'
  ]);
  expect(Object.keys(exported.background).sort()).toEqual(WORLD_BACKGROUND_KEYS);
  expect(exported.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 5,
    gradientId: 'midnight-fjord',
    dim: 0.3,
    blur: 0,
    brightness: 0.92,
    contrast: 1.04,
    vignette: 0.3,
    autoBrightness: true,
    chameleonAccent: true,
    fit: 'cover'
  });

  // Change the live look, then import a tampered backup: renamed World plus
  // unknown upload/remote fields that sanitization must drop.
  await settings.getByRole('button', { name: /Atelier & Worlds/ }).click();
  await expect(settings.getByRole('heading', { level: 1, name: 'Atelier & Worlds' })).toBeVisible();
  await settings.locator('.world-card[aria-label="Cloud Sanctuary World"] .world-apply').click();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'cobalt');
  await expect(page.locator('.cloud-sky-canvas')).toBeVisible();
  await settings.getByRole('button', { name: /Backup & Updates/ }).click();
  await expect(settings.getByRole('heading', { level: 1, name: 'Backup & Updates' })).toBeVisible();

  exported.name = 'Imported Glow';
  exported.unsplashUrl = 'https://example.test/remote-world.jpg';
  exported.localBlob = 'data:image/png;base64,AAAA';
  exported.background.localUrl = 'blob:https://example.test/upload';
  exported.background.unsplashUrl = 'https://images.unsplash.com/remote-scene.jpg';

  const fileInput = settings.locator('.drop-zone input[type="file"]');
  await fileInput.setInputFiles({
    name: 'cove-worlds-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup))
  });
  await expect
    .poll(async () => {
      const stored = await readSettings(page);
      return [stored.worlds.length, stored.worlds.some((world) => world.name === 'Imported Glow')];
    })
    .toEqual([6, true]);
  await expect(page.locator('.cove-toast')).toContainText('Restored settings');

  const restored = (await readSettings(page)).worlds.find(
    (world) => world.name === 'Imported Glow'
  );
  expect(restored?.builtIn).toBe(false);
  expect(restored?.preset).toBe('dusk');
  expect(Object.keys(restored!).sort()).toEqual([
    'background',
    'builtIn',
    'id',
    'name',
    'preset',
    'subtitle'
  ]);
  expect(Object.keys(restored!.background).sort()).toEqual(WORLD_BACKGROUND_KEYS);
  expect('localUrl' in restored!.background).toBe(false);
  expect('unsplashUrl' in restored!.background).toBe(false);
  expect('localBlob' in restored!).toBe(false);
  expect('unsplashUrl' in restored!).toBe(false);
  expect(restored?.background).toMatchObject({
    type: 'wallpaper',
    curatedIndex: 5,
    gradientId: 'midnight-fjord',
    dim: 0.3,
    brightness: 0.92,
    chameleonAccent: true
  });

  await closeSettings(settings);
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'dusk');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /midnight-fjord\.jpg/);

  const afterImport = await openSettingsSection(page, 'Atelier & Worlds');
  const importStudio = afterImport.locator('.world-studio-card');
  await expect(importStudio.locator('.world-card')).toHaveCount(6);
  await expect(importStudio.locator('.room-count-pill')).toHaveText('1 / 12 custom');
  await expect(importStudio.locator('.world-card[aria-label="Imported Glow World"]')).toBeVisible();
  await expect(
    importStudio.locator('.world-card[aria-label="Imported Glow World"] .world-meta')
  ).toContainText('Custom World · dusk · Aurora Fjord');
  await expect(importStudio.locator('.world-card[aria-label="Backup Glow World"]')).toHaveCount(0);
  await closeSettings(afterImport);

  // The imported Worlds and live look survive a reload.
  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'dusk');
  await expect(page.locator('.bg-canvas')).toHaveAttribute('style', /midnight-fjord\.jpg/);
  const persisted = (await readSettings(page)).worlds.find(
    (world) => world.name === 'Imported Glow'
  );
  expect(persisted?.builtIn).toBe(false);
  expect(Object.keys(persisted!.background).sort()).toEqual(WORLD_BACKGROUND_KEYS);
  const finalSettings = await openSettingsSection(page, 'Atelier & Worlds');
  await expect(
    finalSettings.locator('.world-card[aria-label="Imported Glow World"]')
  ).toBeVisible();
});
