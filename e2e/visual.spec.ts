import { test, expect, openCove } from './support';

/**
 * Visual baselines for the core Cove surfaces. Tagged `@visual`; run with
 * `npm run test:visual` (and regenerate with `npm run test:visual -- -u`).
 */

test('home dashboard dark @visual', async ({ page }) => {
  await openCove(page);
  await expect(page.locator('.floating-weather-card .fw-temp')).toContainText('70°');
  await expect(page).toHaveScreenshot('home-dark.png');
});

test('discover edition @visual', async ({ page }) => {
  await openCove(page);
  await page.keyboard.press('d');
  await expect(page.locator('.stage-discover-section')).toContainText('tide pools');
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images]
        .filter((img) => !img.complete)
        .map(
          (img) =>
            new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
        )
    );
  });
  await expect(page).toHaveScreenshot('discover.png');
});

test('focus sanctuary @visual', async ({ page }) => {
  await openCove(page);
  await page.keyboard.press('3');
  await expect(page.locator('main.focus-sanctuary')).toBeVisible();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('focus.png');
});

test('settings studio @visual', async ({ page }) => {
  await openCove(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Cove Settings' })).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page).toHaveScreenshot('settings.png');
});

test('stillwater home @visual', async ({ page }) => {
  await openCove(page);
  await page.keyboard.press('5');
  await expect(page.locator('main.stage-stillwater')).toBeVisible();
  await expect(page.locator('.stage-stillwater .sw-time')).toContainText('09:41');
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('stillwater.png');
});

test('rooms settings @visual', async ({ page }) => {
  await openCove(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'Cove Settings' });
  await expect(settings).toBeVisible();
  await settings
    .locator('.nav-item')
    .filter({ has: page.locator('.nav-title', { hasText: /^Rooms$/ }) })
    .click();
  await expect(settings.getByRole('heading', { level: 1, name: 'Rooms' })).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page).toHaveScreenshot('rooms-settings.png');
});
