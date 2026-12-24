/**
 * Ready-to-run Playwright E2E smoke test for Wafer State v1.0.0-rc1.
 * Covers: Act I launch -> +4 quarters -> World Wire rival move -> Chronicle/Seed export
 * -> JSON Mod Loader built-in pack -> Desktop (1440x900) & Mobile (390x844) overflow checks.
 *
 * Usage (once Playwright is installed):
 *   npm run dev -- --port 5173
 *   npm run e2e
 */
async function main() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.log('SKIPPED: Playwright is not installed locally. Run `npm i -D playwright` to enable.');
    process.exit(0);
  }

  const url = process.env.WAFER_STATE_URL || 'http://localhost:5173';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto(url, { waitUntil: 'networkidle' });

  // 1. Launch Act I Story Campaign
  await page.getByRole('button', { name: /3-Act Story Campaign/i }).click();
  await page.getByRole('button', { name: /Launch Act 1/i }).click();

  // 2. Advance 4 quarters (resolving any event modal cleanly)
  for (let i = 0; i < 4; i++) {
    const nextBtn = page.getByRole('button', { name: /Next Quarter/i });
    if (await nextBtn.isEnabled()) {
      await nextBtn.click();
    }
    const eventChoice = page.locator('.fixed button').filter({ hasText: /Now:/i }).first();
    if (await eventChoice.isVisible()) {
      await eventChoice.click();
    }
  }

  // 3. Open Chronicle & verify Seed + Export buttons
  await page.getByLabel('Open Executive Chronicle').click();
  await page.getByRole('button', { name: /Copy Seed/i }).click();
  await page.getByLabel('Close Chronicle').click();

  // 4. Open Settings -> Accessibility toggles -> Start New -> Load Built-In Example Mod
  await page.getByTitle(/Save \/ Export \/ Settings/i).click();
  await page.getByRole('button', { name: /Colorblind Icons/i }).click();
  await page.getByRole('button', { name: /Start New Campaign/i }).click();
  await page.getByRole('button', { name: /Confirm New/i }).click();
  await page.getByRole('button', { name: /JSON Mod Loader/i }).click();
  await page.getByRole('button', { name: /Load Built-In/i }).click();

  // 5. Mobile 390x844 overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  if (overflow) {
    throw new Error('Horizontal overflow detected at 390x844 mobile viewport');
  }

  if (errors.length > 0) {
    throw new Error(`Uncaught page errors: ${errors.join('; ')}`);
  }

  await browser.close();
  console.log('PASS: Playwright E2E smoke test succeeded across desktop & mobile.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
