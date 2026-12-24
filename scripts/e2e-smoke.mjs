/**
 * Ready-to-run Playwright E2E smoke test for Wafer State.
 * Usage (once Playwright is installed):
 *   npm run dev -- --port 5173
 *   node scripts/e2e-smoke.mjs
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
  await page.getByRole('button', { name: /Commission Megafab/i }).click();

  // Open Tech Tree and close
  await page.getByTitle(/Open Tech Tree/i).click();
  await page.getByLabel('Close Tech Tree').click();

  // Open Fabipedia drawer and close
  await page.getByTitle(/Open Fabipedia/i).click();
  await page.getByLabel('Close Fabipedia').click();

  // Advance 1 quarter and verify auto-save persistence across reload
  await page.getByRole('button', { name: /Next Quarter/i }).click();
  await page.reload({ waitUntil: 'networkidle' });
  const bodyText = await page.textContent('body');
  if (!bodyText || !bodyText.includes('Q2/40')) {
    throw new Error('Expected persisted Q2/40 state after reload');
  }

  // Mobile 360px overflow check
  await page.setViewportSize({ width: 360, height: 780 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  if (overflow) {
    throw new Error('Horizontal overflow detected at 360px mobile viewport');
  }

  if (errors.length > 0) {
    throw new Error(`Uncaught page errors: ${errors.join('; ')}`);
  }

  await browser.close();
  console.log('PASS: Playwright E2E smoke test succeeded.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
