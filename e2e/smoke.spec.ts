import { test, expect, openCove } from './support';

const HEAVY_SURFACES = [
  'CommandPalette',
  'CoveNewsModal',
  'DiscoverFeed',
  'DockToolsPanel',
  'EditModeBar',
  'FocusReviewModal',
  'LibraryModal',
  'MindModal',
  'OnboardingModal',
  'QuickCaptureModal',
  'SettingsStudio',
  'SidekickPanel',
  'SmartEngineModal',
  'SoundMixerPopover',
  'StudioGallery',
  'TabSessionsModal'
];

test('boots offline into the calm local-first dashboard', async ({ page, network }) => {
  await openCove(page);

  await expect(page).toHaveTitle(/Cove/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'cobalt');

  // The persistent side dock is a compact single-column rail, not a full-height strip.
  const dockBox = await page.locator('.side-dock').boundingBox();
  expect(dockBox).not.toBeNull();
  expect(dockBox!.height).toBeLessThanOrEqual(340);
  expect(dockBox!.width).toBeLessThanOrEqual(64);
  // Secondary tools stay tucked behind the Tools disclosure until requested.
  await expect(page.getByRole('button', { name: 'Tools', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false'
  );
  await expect(page.getByRole('region', { name: 'Cove tools' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Quick Capture', exact: true })).toHaveCount(0);

  // Fixed clock: 2026-03-20 09:41 UTC.
  await expect(page.locator('.clock-numerals')).toContainText('9:41');
  await expect(page.getByText('Good morning').first()).toBeVisible();

  // Stubbed weather (21°C → 70°F in the default en-US locale) and discover fixtures render offline.
  await expect(page.locator('.floating-weather-card .fw-temp')).toContainText('70°');
  await expect(page.locator('.floating-weather-card')).toContainText('58%');
  await expect(page.getByRole('button', { name: /Open Cove Discover/ })).toContainText('4 Verified Stories');

  // First paint stayed within the local shell: heavy surfaces are not requested yet.
  for (const surface of HEAVY_SURFACES) {
    expect(
      network.requestedPaths.some((path) => path.includes(`/assets/${surface}-`)),
      `${surface} must not load on first paint`
    ).toBe(false);
  }

  // Only documented public endpoints were contacted; nothing analytics-like or hidden.
  expect([...network.unexpectedHosts]).toEqual([]);
  expect([...network.externalHosts].sort()).toEqual([
    'api.open-meteo.com',
    'feeds.arstechnica.com',
    'feeds.bbci.co.uk',
    'www.google.com'
  ]);
});

test('dock tools disclosure supports keyboard, focus return, and dismissal', async ({ page }) => {
  await openCove(page);
  const tools = page.getByRole('button', { name: 'Tools', exact: true });
  const panel = page.getByRole('region', { name: 'Cove tools' });

  // Enter opens the panel and moves focus to its first tool.
  await tools.focus();
  await page.keyboard.press('Enter');
  await expect(tools).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Quick Capture', exact: true })).toBeFocused();

  // Arrow keys and Home/End move through the tool rows; Escape closes and restores focus.
  await page.keyboard.press('ArrowDown');
  await expect(panel.getByRole('button', { name: 'Sidekick', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(panel.locator('.dock-tool').last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(panel.getByRole('button', { name: 'Quick Capture', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(tools).toHaveAttribute('aria-expanded', 'false');
  await expect(tools).toBeFocused();

  // Clicking outside or switching stages dismisses the panel.
  await tools.click();
  await expect(panel).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(panel).toHaveCount(0);
  await tools.click();
  await expect(panel).toBeVisible();
  await page.getByRole('button', { name: 'Stillwater Home', exact: true }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.locator('main.stage-stillwater')).toBeVisible();
});

test('loads lazy surfaces on demand and keyboard stages work', async ({ page, network }) => {
  await openCove(page);

  // Command palette lazy-loads on Ctrl+K and answers local math instantly.
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.type('48 * 19.5');
  await expect(page.locator('.instant-banner')).toContainText('936');
  expect(network.requestedPaths.some((path) => path.includes('/assets/CommandPalette-'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Discover is a lazy full section that renders the fixture edition.
  await page.keyboard.press('d');
  await expect(page.getByRole('heading', { level: 1, name: 'Cove Discover' })).toBeAttached();
  await expect(page.locator('.stage-discover-section')).toContainText('tide pools');
  expect(network.requestedPaths.some((path) => path.includes('/assets/DiscoverFeed-'))).toBe(true);
  await page.keyboard.press('d');
  await expect(page.locator('.stage-bento')).toBeVisible();

  // Focus sound mixer lazy-loads on `m`.
  await page.keyboard.press('m');
  await expect(page.locator('.ns-hero')).toBeVisible();
  expect(network.requestedPaths.some((path) => path.includes('/assets/SoundMixerPopover-'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.ns-hero')).toHaveCount(0);

  // Stage shortcuts 1–5 switch the main landmark without a reload.
  await page.keyboard.press('2');
  await expect(page.locator('main.stage-ambient')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Cove ambient home' })).toBeAttached();

  await page.keyboard.press('3');
  await expect(page.locator('main.focus-sanctuary')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Focus Sanctuary' })).toBeAttached();

  await page.keyboard.press('4');
  await expect(page.locator('main.stage-stillness')).toBeVisible();

  await page.keyboard.press('5');
  await expect(page.locator('main.stage-stillwater')).toBeVisible();
  await expect(page.locator('.stage-stillwater .sw-time')).toContainText('09:41');
  expect(network.requestedPaths.some((path) => path.includes('/assets/EditModeBar-'))).toBe(false);

  await page.keyboard.press('1');
  await expect(page.locator('main.stage-bento')).toBeVisible();
});

test('light/dark choice persists locally across reloads', async ({ page }) => {
  await openCove(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.reload();
  await expect(page.locator('.cove-viewport')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cove:settings') || '{}'));
  expect(saved.theme).toBe('light');
  expect(saved.version).toBe(11);
  expect(saved.layoutDensity).toBe('balanced');
  expect(saved.rooms.map((room: { name: string }) => room.name)).toEqual(['Plan', 'Read', 'Write']);
  expect(saved.worlds.map((world: { name: string }) => world.name)).toEqual([
    'Cloud Sanctuary',
    'Still Horizon',
    'Aurora Fjord',
    'Kyoto Rain',
    'Twilight Café'
  ]);
});

test('settings studio opens, searches, and saves without errors', async ({ page, network }) => {
  await openCove(page);

  await page.keyboard.press(',');
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole('heading', { level: 1, name: 'General & Profile' })).toBeVisible();
  expect(network.requestedPaths.some((path) => path.includes('/assets/SettingsStudio-'))).toBe(true);

  // Search finds settings across sections.
  await settings.getByRole('searchbox', { name: 'Search settings' }).fill('pomodoro');
  await expect(settings.getByText('Pomodoro Durations (Minutes)')).toBeVisible();

  // Open the Focus & Schedule section and change a number input.
  await settings.getByRole('searchbox', { name: 'Search settings' }).fill('');
  await settings.locator('.nav-item').filter({ hasText: 'Focus & Schedule' }).click();
  const workMinutes = settings.getByLabel('Focus sprint minutes');
  await workMinutes.fill('42');
  await workMinutes.blur();

  await settings.getByRole('button', { name: /Done/ }).click();
  await expect(settings).toHaveCount(0);

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cove:settings') || '{}'));
  expect(saved.focus.workMinutes).toBe(42);
});

test('legacy stored settings migrate to the current schema at boot', async ({ page }) => {
  const legacy = {
    version: 6,
    userName: 'Old Friend',
    language: 'en',
    theme: 'light',
    preset: 'cedar',
    layoutMode: 'minimal',
    focus: { workMinutes: 42, soundMix: { rain: 0.5 } },
    background: { type: 'wallpaper', curatedIndex: 5, blur: 12 }
  };
  await page.addInitScript((value) => {
    localStorage.setItem('cove:settings', JSON.stringify(value));
    localStorage.setItem('cove_fast_boot', JSON.stringify({ version: 6 }));
    localStorage.setItem('cove:onboardingDismissed', 'true');
  }, legacy);

  await page.goto('/');
  await expect(page.locator('.cove-viewport')).toBeVisible();
  // Layout 2.0: `minimal` becomes `ambient`; v8 resets the old theme to midnight cobalt;
  // v9 adds starter Rooms and the default Bento density; v10 adds starter Worlds;
  // v11 adds reader typography, optional Cove Mind settings, and focus review fields.
  await expect(page.locator('main.stage-ambient')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-preset', 'cobalt');

  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('cove:settings') || '{}'));
  expect(migrated.version).toBe(11);
  expect(migrated.layoutMode).toBe('ambient');
  expect(migrated.theme).toBe('dark');
  expect(migrated.preset).toBe('cobalt');
  expect(migrated.background.type).toBe('cloud');
  expect(migrated.layoutDensity).toBe('balanced');
  expect(migrated.activeRoomId).toBe('room-plan');
  expect(migrated.rooms.map((room: { name: string }) => room.name)).toEqual(['Plan', 'Read', 'Write']);
  expect(migrated.worlds).toHaveLength(5);
  expect(migrated.worlds.every((world: { builtIn: boolean }) => world.builtIn === true)).toBe(true);
  expect(migrated.focus.workMinutes).toBe(42);
  expect(migrated.focus.soundMix.rain).toBe(0.5);
  expect(migrated.focus.soundMix.wind).toBe(0);
  expect(migrated.focus.soundMix.brown).toBe(0);
  expect(migrated.focus.dismissedSoundKey).toBe('');
  expect(migrated.reader).toEqual({ fontMode: 'serif', fontScale: 'md', paperTone: 'glass' });
  expect(migrated.mind).toEqual({ enabled: false, endpoint: '', model: '' });
  expect(migrated.userName).toBe('Old Friend');
});
