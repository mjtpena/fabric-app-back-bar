/**
 * Capture the 6 high-signal redesign screenshots for Back Bar.
 * Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const ADMIN = 'demo-admin';

async function prep(page: Parameters<typeof openApp>[0], path: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page, path, ADMIN);
  await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
  await page.waitForTimeout(500);
}

test.describe('light', () => {
  test.use({ colorScheme: 'light' });

  test('stage light', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots.');
    const phone = info.project.name === 'phone';
    await prep(page, '/');
    await page.screenshot({ path: `docs/redesign/${phone ? 'phone' : 'desktop'}-light-stage.png` });
  });

  test('lens light', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS || info.project.name === 'phone', 'Desktop only');
    await prep(page, '/');
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Burn risk/ }).click();
    await page.getByText(/runs dry/).first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });
  });

  test('tool light', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS || info.project.name === 'phone', 'Desktop only');
    await prep(page, '/par-sheet');
    await page.screenshot({ path: 'docs/redesign/desktop-tool.png', fullPage: true });
  });
});

test.describe('dark', () => {
  test.use({ colorScheme: 'dark' });

  test('stage dark', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots.');
    const phone = info.project.name === 'phone';
    await prep(page, '/');
    await page.screenshot({ path: `docs/redesign/${phone ? 'phone' : 'desktop'}-dark-stage.png` });
  });
});
