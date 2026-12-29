import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const baseURL = `http://127.0.0.1:${PORT}`;
const EVERYWHERE_PORT = 4174;
const everywhereURL = `http://127.0.0.1:${EVERYWHERE_PORT}`;

/**
 * Cove browser quality harness.
 *
 * `test:e2e` runs smoke + axe accessibility checks against the built `dist/`
 * preview server. Visual snapshots are tagged `@visual` and run separately via
 * `test:visual` because pixel baselines are sensitive to platform fonts.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  snapshotDir: './e2e/__screenshots__',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Axe runs are CPU-bound; capping local workers keeps multi-page scans from starving each other.
  workers: process.env.CI ? 1 : 4,
  timeout: 60_000,
  expect: {
    timeout: 7_500,
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.015
    }
  },
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
    : 'list',
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    colorScheme: 'dark',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 }
      }
    }
  ],
  webServer: [
    {
      command: 'npm run preview -- --strictPort',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000
    },
    {
      command: 'npm run preview:everywhere -- --strictPort',
      url: everywhereURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000
    }
  ]
});
