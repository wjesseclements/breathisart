import { test, expect } from '@playwright/test';
test('guide compares patterns and selects one without starting a session', async ({ page }) => {
  await page.goto('/?pattern=sigh');
  await page.getByRole('link', { name: 'The science of slow breathing' }).click();
  await expect(page.locator('#patterns article')).toHaveCount(5);
  await expect(page.locator('button.entry').filter({ hasText: 'Selected' })).toContainText(
    'Physiological Sigh',
  );
  const entry = page.getByRole('button', { name: /Extended Exhale/ });
  await entry.click();
  const region = page.locator('#notes-calm');
  const slider = region.getByRole('slider');
  await region.getByRole('button', { name: 'Play one cycle' }).click();
  await region.getByRole('button', { name: 'Stop animation' }).click();
  await slider.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', /exhale 10.0 seconds/);
  await region.getByRole('button', { name: 'Select pattern' }).click();
  await expect(page.getByRole('button', { name: 'Extended Exhale', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Begin', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Extended Exhale', exact: true })).toBeVisible();
});
test('shared pattern survives a research visit and reduced motion keeps manual illustrations', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?p=in4-out4&n=Ocean');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('link', { name: 'Research', exact: true }).click();
  await page.getByRole('button', { name: 'Physiology' }).click();
  await expect(page.getByRole('button', { name: 'Play one cycle' })).toHaveCount(0);
  await page.getByRole('slider').press('Home');
  await expect(page.getByRole('slider')).toHaveValue('0');
  await page.getByRole('button', { name: 'See supporting studies' }).click();
  await page.locator('#studies summary').first().click();
  await expect(page.locator('#studies details').first().getByRole('link')).toBeVisible();
  await page
    .getByRole('button', { name: /Back to breathing/ })
    .first()
    .click();
  await expect(page.getByRole('button', { name: 'Save this pattern' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ocean', exact: true })).toBeVisible();
});
