import { test, expect, type Page } from '@playwright/test';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const begin = (p: Page) => button(p, 'Begin');
async function seed(page: Page, state: object) {
  await page.addInitScript(
    (value) =>
      localStorage.setItem('stillpoint:settings', JSON.stringify({ state: value, version: 0 })),
    state,
  );
}
test('idle, skip, pause, resume, finish and repeat', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.clock.fastForward(5000);
  await expect(begin(page)).toBeVisible();
  await begin(page).click();
  await button(page, 'Skip').click();
  await expect(button(page, 'Box Breathing')).toHaveCount(0);
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() => !!document.activeElement?.closest('[inert],[aria-hidden=true]')),
    ).toBe(false);
  }
  await button(page, 'Pause breathing session').click();
  await page.clock.fastForward(30000);
  await button(page, 'Resume breathing session').click();
  await page.clock.fastForward(5500);
  await page.keyboard.press('Escape');
  await page.clock.fastForward(4000);
  await expect(button(page, 'Repeat')).toBeVisible();
  await button(page, 'Repeat').click();
  await expect(button(page, 'Skip')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.clock.fastForward(3000);
  await page.keyboard.press('ArrowRight');
  await expect(begin(page)).toBeVisible();
});
test('sigh shortcut preserves instant start and second cue', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?pattern=sigh');
  await expect(button(page, 'Physiological Sigh')).toBeVisible();
  await begin(page).click();
  await expect(button(page, 'Pause breathing session')).toBeVisible();
  await page.clock.fastForward(3200);
  await expect(page.getByText(/Inhale again/i).first()).toBeAttached();
});
test('custom minutes, drawer focus and restoration', async ({ page }) => {
  await page.goto('/');
  const opener = button(page, 'Open settings');
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await button(page, 'Close settings').click();
  await expect(opener).toBeFocused();
  await expect(dialog).toHaveCount(0);
  await button(page, 'Open-ended').click();
  const minutes = page.getByRole('spinbutton', { name: 'Minutes' });
  await minutes.fill('');
  await minutes.pressSequentially('30');
  await minutes.press('Enter');
  await page.reload();
  await button(page, '30 min').click();
  await expect(minutes).toHaveValue('30');
});
test('legacy storage keeps valid patterns and recovers selection', async ({ page }) => {
  await seed(page, {
    selectedPatternId: 'bad',
    customPatterns: [
      null,
      { id: 'bad', name: 'X', phases: [] },
      { id: 'ok', name: 'Good', phases: [{ kind: 'inhale', seconds: 2 }] },
    ],
  });
  await page.goto('/');
  await expect(button(page, 'Box Breathing')).toBeVisible();
  await button(page, 'Box Breathing').click();
  await expect(page.getByRole('button', { name: /^Good/ })).toBeVisible();
});
test('shared pattern saved, edited, reloaded and deleted', async ({ page }) => {
  await page.goto('/?p=in4-out4&n=Ocean');
  await button(page, 'Save this pattern').click();
  await button(page, 'Ocean').click();
  await button(page, 'Edit Ocean').click();
  await page.getByPlaceholder('e.g. Evening wind-down').fill('Lake');
  await button(page, 'Save changes').click();
  await page.reload();
  await expect(button(page, 'Lake')).toBeVisible();
  await button(page, 'Lake').click();
  await button(page, 'Edit Lake').click();
  await button(page, 'Delete pattern').click();
  await button(page, 'Keep editing').click();
  await button(page, 'Delete pattern').click();
  await button(page, 'Delete').click();
  await expect(button(page, 'Lake')).toHaveCount(0);
});
test('timer crosses multiple phases and closes once while muted', async ({ page }) => {
  await page.clock.install();
  await seed(page, { sessionLengthMin: 3, leadInSeconds: 0 });
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        document.title = 'Unexpected audio';
      }
    };
  });
  await page.goto('/?p=in0.5-out0.5&n=Quick');
  await begin(page).click();
  await page.clock.fastForward(181005);
  await expect(button(page, 'Session ending')).toBeVisible();
  await page.clock.fastForward(4000);
  await expect(page.getByRole('heading', { name: '3 min' })).toBeVisible();
  await expect(page.getByText('Quick · 180 cycles', { exact: true })).toBeVisible();
  await expect(page).not.toHaveTitle('Unexpected audio');
});
test('visibility pause and return', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?pattern=sigh');
  await begin(page).click();
  const visibility = (state: string) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);
  await visibility('hidden');
  await page.clock.fastForward(3000);
  await visibility('visible');
  await expect(page.getByText('Paused while you were away')).toBeVisible();
  await button(page, 'Resume').click();
  await visibility('hidden');
  await page.clock.fastForward(121000);
  await visibility('visible');
  await expect(begin(page)).toBeFocused();
});
test('reduced motion disables idle animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(begin(page)).toBeVisible();
  await expect(page.locator('.animate-ambient')).toHaveCount(0);
});
test('production worker serves offline reload', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(begin(page)).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(begin(page)).toBeVisible();
});
test('new pattern can be created and reached by keyboard among many saved patterns', async ({
  page,
}) => {
  await seed(page, {
    customPatterns: Array.from({ length: 24 }, (_, i) => ({
      id: 'p' + i,
      name: 'Evening practice ' + i,
      phases: [
        { kind: 'inhale', seconds: 4 },
        { kind: 'exhale', seconds: 6 },
      ],
    })),
  });
  await page.goto('/');
  await button(page, 'Box Breathing').click();
  await page.getByRole('button', { name: /New pattern/ }).click();
  await page.getByPlaceholder('e.g. Evening wind-down').fill('Quiet');
  await button(page, 'Save pattern').click();
  const selected = button(page, 'Quiet');
  await expect(selected).toBeVisible();
  await expect(selected).toBeInViewport();
  await selected.focus();
  await page.keyboard.press('ArrowRight');
  await expect(button(page, 'Box Breathing')).toBeFocused();
});
test('Box crosses the target during an inhale and ends after exhaling', async ({ page }) => {
  await page.clock.install();
  await seed(page, { sessionLengthMin: 3, leadInSeconds: 0 });
  await page.goto('/');
  await begin(page).click();
  await page.clock.fastForward(181000);
  await expect(page.getByText('Finishing', { exact: true }).last()).toBeVisible();
  await page.clock.fastForward(7500);
  await page.clock.fastForward(4000);
  await expect(page.getByText('Box Breathing · 11 cycles', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '3 min 8 sec' })).toBeVisible();
});

test('Tidal Opal renders and suspends sound on pause and mute', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    // Exercise real browser scheduling without sending audio to the device.
    const connect = AudioNode.prototype.connect;
    const counts = { starts: 0, stops: 0 };
    Object.assign(window, { counts });
    AudioNode.prototype.connect = function (this: AudioNode, dest: AudioNode, ...args: number[]) {
      if (dest instanceof AudioDestinationNode) return dest;
      return Reflect.apply(connect, this, [dest, ...args]);
    } as typeof connect;
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      counts.starts++;
      start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      counts.stops++;
      stop.apply(this, args);
    };
  });
  await page.goto('/?pattern=sigh');
  const art = page.locator('button[data-status] canvas');
  await expect(art).toBeVisible();
  const center = () =>
    art.evaluate((el: HTMLCanvasElement) =>
      Array.from(el.getContext('2d')!.getImageData(el.width / 2, el.height / 2, 1, 1).data),
    );
  const idle = await center();
  expect(idle[3]).toBe(255);
  const speaker = button(page, 'Session sounds');
  await speaker.click();
  await begin(page).click();
  const count = () =>
    page.evaluate(
      () => (window as unknown as { counts: { starts: number; stops: number } }).counts,
    );
  await expect.poll(async () => (await count()).starts).toBeGreaterThanOrEqual(4);
  await expect.poll(center).not.toEqual(idle);
  await button(page, 'Pause breathing session').click();
  const paused = await count();
  expect(paused.stops).toBeGreaterThanOrEqual(paused.starts);
  await button(page, 'Resume breathing session').click();
  await expect.poll(async () => (await count()).starts).toBeGreaterThan(paused.starts);
  await speaker.click();
  const muted = await count();
  expect(muted.stops).toBeGreaterThanOrEqual(muted.starts);
  expect(errors).toEqual([]);
});
test('soundscape preferences survive reload', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Open settings').click();
  await button(page, 'Air').click();
  await button(page, 'Stop preview').click();
  await expect(page.getByRole('switch', { name: 'Session sounds' })).not.toBeChecked();
  await page.getByLabel('Resonance on holds').uncheck();
  await page.getByLabel('Breath tone').press('Home');
  await page.reload();
  await button(page, 'Open settings').click();
  await expect(button(page, 'Air')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Resonance on holds')).not.toBeChecked();
  await expect(page.getByLabel('Breath tone')).toHaveValue('0');
});
test('dim mode and duration survive reload, pattern menu restores focus', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Open settings').click();
  await page.getByRole('button', { name: /^Appearance/ }).click();
  const panel = page.getByRole('dialog');
  const normal = await panel.evaluate((el) => getComputedStyle(el).color);
  await page.getByLabel('Dim in dark mode').check();
  await expect(panel).not.toHaveCSS('color', normal);
  await button(page, 'Light').click();
  await expect(page.getByLabel('Dim in dark mode')).toBeHidden();
  await expect(page.locator('.scene canvas').first()).toHaveCSS('filter', 'none');
  await button(page, 'Dark').click();
  await expect(page.getByLabel('Dim in dark mode')).toBeChecked();
  await button(page, 'Close settings').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button(page, 'Open-ended').click();
  await page.getByLabel('Minutes', { exact: true }).fill('17');
  await button(page, 'Set duration').click();
  await page.reload();
  await expect(button(page, '17 min')).toBeVisible();
  await expect(page.locator('.scene canvas').first()).toHaveCSS('filter', /brightness/);
  const pattern = button(page, 'Box Breathing');
  await pattern.focus();
  await pattern.press('Enter');
  await page.keyboard.press('Escape');
  await expect(pattern).toBeFocused();
  await pattern.click();
  await page.getByRole('button', { name: /^Extended Exhale/ }).click();
  await expect(button(page, 'Extended Exhale')).toBeVisible();
});
test('settings accordion exposes pattern management and persists countdown', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Open settings').click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: /^Breathing/ }).click();
  await expect(button(page, 'Shore')).toBeHidden();
  await button(page, '5 sec').click();
  await panel.getByRole('button', { name: /Manage patterns/ }).click();
  await button(page, 'New pattern').click();
  await expect(page.getByPlaceholder('e.g. Evening wind-down')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  await button(page, 'Open settings').click();
  await expect(panel.getByRole('button', { name: /Breathing.*5 sec/ })).toBeVisible();
});
test('Tidal Studio templates, holds, preview and discard preserve the session', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Box Breathing').click();
  await page.getByRole('button', { name: /New pattern/ }).click();
  const start = button(page, 'Start from');
  await start.focus();
  await start.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Start from' });
  await expect(menu.getByRole('button')).toHaveCount(6);
  await page.keyboard.press('Escape');
  await expect(start).toBeFocused();
  await start.click();
  await menu.getByRole('button', { name: /Physiological Sigh/ }).click();
  await expect(page.getByLabel('Phase 2 seconds')).toHaveValue('1.5');
  await start.click();
  await menu.getByRole('button', { name: /Coherent Breathing/ }).click();
  await button(page, 'Lengthen Hold in').click();
  await expect(page.getByLabel('Hold in seconds')).toHaveValue('0.5');
  await expect(page.locator('.dial > svg > circle')).toHaveCount(3);
  await button(page, 'Try pattern').click();
  await button(page, 'Sound off').click();
  await button(page, 'Pause preview').click();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Inhale seconds')).toHaveValue('5.5');
  await page.keyboard.press('Escape');
  await button(page, 'Keep editing').click();
  await expect(page.getByLabel('Hold in seconds')).toHaveValue('0.5');
  await page.keyboard.press('Escape');
  await button(page, 'Discard').click();
  await expect(begin(page)).toBeVisible();
  await expect(button(page, 'Session sounds')).toHaveAttribute('aria-pressed', 'false');
});

test.describe('Lantern touch controls', () => {
  test.use({ hasTouch: true });
  test('the hidden dock wakes without pausing and stays available during pause', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/');
    await begin(page).tap();
    await button(page, 'Skip').tap();
    const pause = button(page, 'Pause');
    const dock = page.locator('.dock');
    await page.clock.fastForward(9000);
    await expect(dock).toHaveCSS('opacity', '1');
    const point = await pause.boundingBox();
    if (!point) throw Error('Missing pause target');
    await page.clock.fastForward(1200);
    await expect(dock).toHaveCSS('opacity', '0');
    await expect(button(page, 'End session')).toBeVisible();
    await page.touchscreen.tap(point.x + point.width / 2, point.y + point.height / 2);
    await expect(dock).toHaveCSS('opacity', '1');
    await pause.tap();
    await page.clock.fastForward(12000);
    await button(page, 'Resume').tap();
    await expect(dock).toHaveCSS('opacity', '1');
    await button(page, 'End session').tap();
    await page.clock.fastForward(4000);
    await button(page, 'Done').tap();
    await expect(begin(page)).toBeVisible();
  });
});

test('Tidal Cove confirms duration changes and discards cancelled drafts', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Open-ended').click();
  const panel = page.getByRole('dialog', { name: 'Duration' });
  await panel.getByRole('button', { name: '10 min' }).click();
  await button(page, 'Close').click();
  await button(page, 'Open-ended').click();
  await expect(panel.getByRole('button', { name: /Open-ended/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await panel.getByRole('button', { name: '10 min' }).click();
  await button(page, 'Set duration').click();
  await button(page, '10 min').click();
  const minutes = page.getByRole('spinbutton', { name: 'Minutes' });
  for (const value of ['', '0', '181', '2.5']) {
    await minutes.fill(value);
    await expect(button(page, 'Set duration')).toBeDisabled();
  }
  await minutes.fill('17');
  await button(page, 'One minute more').click();
  await button(page, 'Set duration').click();
  await button(page, '18 min').click();
  await panel.getByRole('button', { name: /Open-ended/ }).click();
  await button(page, 'Set duration').click();
  await expect(button(page, 'Open-ended')).toBeVisible();
});

test('countdown cancellation and accidental starts return directly to Begin', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await begin(page).click();
  await button(page, 'End session').click();
  await expect(begin(page)).toBeFocused();
  await begin(page).click();
  await button(page, 'Skip').click();
  await page.clock.fastForward(1500);
  await button(page, 'Pause').click();
  await page.clock.fastForward(9000);
  await button(page, 'End session').click();
  await page.clock.fastForward(600);
  await expect(begin(page)).toBeFocused();
  await expect(button(page, 'Done')).toHaveCount(0);
});
test('a short cycle earns Afterglow and the resting orb cannot restart it', async ({ page }) => {
  await page.clock.install();
  await seed(page, { leadInSeconds: 0 });
  await page.goto('/?p=in0.5-out0.5&n=Quick');
  await begin(page).click();
  await page.clock.fastForward(1100);
  await button(page, 'End session').click();
  await button(page, 'Skip closing animation').click();
  await expect(button(page, 'Done')).toBeFocused();
  await expect(page.getByText(/Quick · [1-9] cycle/)).toBeVisible();
  const orb = page.locator('button[data-status]');
  await expect(orb).toBeDisabled();
  await orb.click({ force: true });
  await button(page, 'Done').evaluate((el) => el.blur());
  await page.keyboard.press('Space');
  await expect(button(page, 'Pause')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(begin(page)).toBeFocused();
});
test('reduced motion skips the long closing animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/?pattern=sigh');
  await begin(page).click();
  await page.clock.fastForward(5500);
  await button(page, 'End session').click();
  await expect(button(page, 'Done')).toBeVisible({ timeout: 1200 });
  await button(page, 'Done').click();
  await expect(begin(page)).toBeFocused();
});

test('keyboard timeline access and Escape protect an uncommitted field', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Box Breathing').click();
  await page.getByRole('button', { name: /New pattern/ }).click();
  const timeline = page.getByRole('group', { name: 'Cycle timeline' });
  await timeline.getByRole('button', { name: /Edit phase 1/ }).press('Enter');
  const inhale = page.getByLabel('Inhale seconds');
  await expect(inhale).toBeFocused();
  await inhale.fill('7');
  await page.keyboard.press('Escape');
  await expect(inhale).toHaveValue('7');
  await page.keyboard.press('Escape');
  await button(page, 'Keep editing').click();
  await expect(inhale).toHaveValue('7');
  await button(page, 'Try pattern').click();
  await button(page, 'Return to editor').click();
  await expect(button(page, 'Try pattern')).toBeFocused();
  await button(page, 'Advanced sequence ›').click();
  await expect(page.getByRole('group', { name: 'Phase 1', exact: true })).toBeVisible();
});

test('shared patterns keep the primary actions and safety line on screen', async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?p=in5.5-h1-out6-h2&n=ABCDEFGHIJKLMNOPQRSTUVWX');
    for (const item of [
      begin(page),
      button(page, 'Save this pattern'),
      button(page, 'Dismiss'),
      page.getByText(/Go gently/),
    ]) {
      await expect(item).toBeInViewport({ ratio: 0.99 });
    }
  }
});
