import { expect, test } from '@playwright/test';

import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

const ADMIN = 'demo-admin';
const BARTENDER = 'demo-bartender';

test('smoke: loads centrepiece, switches lens, focuses Today item, no console errors', async ({ page }, info) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/', ADMIN);

  // Centrepiece SVG renders
  await expect(page.getByRole('img', { name: /Back-bar shelf/ })).toBeVisible();

  // Switch lens
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Burn risk/ }).click();

  // Focus a Today item (on phone, open Today drawer first)
  if (info.project.name === 'phone') {
    await page.getByRole('button', { name: /^Today/ }).click();
  }
  await page.getByText(/runs dry/).first().click();
  await expect(page.getByTestId('focused-bottle-card')).toBeVisible();

  await assertNoHorizontalScroll(page);
  consoleWatch.assertClean();
});

test('AC #3: scrubbing timeline changes bottle levels monotonically and dry-before-close tag is shown', async ({ page }) => {
  await openApp(page, '/', ADMIN);

  const slider = page.getByTestId('timeline-slider');
  await slider.fill('0');
  const firstBottle = page.locator('[data-testid^="bottle-"]').first();
  const remAt0 = Number(await firstBottle.getAttribute('data-remaining'));

  await slider.fill('4');
  const remAt4 = Number(await firstBottle.getAttribute('data-remaining'));
  expect(remAt0).toBeGreaterThanOrEqual(remAt4);

  // Seeded dry-before-close wine shows its amber dry tag
  await expect(page.getByText(/dry \d{2}:\d{2}/i).first()).toBeVisible();
});

test('AC #4: bartender logs pours on Speed Rail and cannot edit products on Par Sheet', async ({ page }) => {
  await openApp(page, '/speed-rail', BARTENDER);
  const before = Number(await page.getByTestId('speed-rail-total-pours').textContent());
  await page.getByRole('button', { name: /Pour \+5 Marlborough Sauvignon/ }).click();
  await expect(page.getByTestId('speed-rail-total-pours')).toHaveText(String(before + 5));

  await openApp(page, '/par-sheet', BARTENDER);
  await expect(page.getByRole('button', { name: /Add product/ })).toBeDisabled();
});

test('AC #5: list view shows the same cases and cost as Par Sheet', async ({ page }) => {
  await openApp(page, '/', ADMIN);
  await page.getByRole('radio', { name: 'List' }).click();
  const listCases = (await page.getByTestId('list-total-cases').textContent())?.trim();
  const listCost = (await page.getByTestId('list-total-cost').textContent())?.trim();

  await openApp(page, '/par-sheet', ADMIN);
  const parCases = (await page.getByTestId('par-total-cases').textContent())?.trim();
  const parCost = (await page.getByTestId('par-total-cost').textContent())?.trim();

  expect(listCases).toBe(`${parCases} cases`);
  expect(listCost).toBe(parCost);
});
