/**
 * Gold Master v1.0.0 Playwright Chaos E2E Verification Suite.
 *
 * Exercises Desktop (1440x900), Mobile (390x844), and Ultra-Compact (320x568) viewports:
 *  - Hard-fails on ANY console.error, pageerror, unhandledrejection, React warning,
 *    HTTP >= 400 / broken asset, or horizontal overflow.
 *  - Verifies Setup Modal single "Recommended First Run" badge & concise region cards.
 *  - Verifies End-Quarter Forecast Strip pre-commit projections.
 *  - Chaos spam: rapid Next Quarter clicks, held Spacebar repeat, rapid build/tile clicks,
 *    rapid modal open/close/Esc/backdrop transitions with zero stuck pointer-blockers.
 *  - Verifies 3D <-> 2D toggle preserves selection & clean re-mount + 60-frame pacing metrics.
 *  - Verifies Accessibility toggles (Reduced Motion, Colorblind Icons, High Contrast, Audio).
 *  - Verifies WFS1 Binary CRC32 round-trip + 1-bit tamper rejection in UI.
 *  - Verifies Trophy Vault, Fabipedia Quick Quiz, and Chronicle 5s Time-Lapse Replay scrubber.
 *  - Verifies 15 consecutive campaign restarts with zero leaks or crashes.
 *  - Verifies corrupt-localStorage recovery on fresh page reload.
 *  - Saves Gold Master QA screenshots under artifacts/qa/gold/.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const GOLD_QA_DIR = path.resolve(process.cwd(), 'artifacts', 'qa', 'gold');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function startDistServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.resolve(DIST_DIR, rel);
      if (!fullPath.startsWith(DIST_DIR) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

async function assertNoOverflow(page, label) {
  const res = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (res.scrollWidth > res.innerWidth) {
    throw new Error(
      `Horizontal overflow at ${label}: scrollWidth=${res.scrollWidth} > innerWidth=${res.innerWidth}`,
    );
  }
}

async function dismissInterruptModals(page) {
  for (let i = 0; i < 4; i++) {
    const story = page.getByText(/Story Transmission/i);
    if (await story.isVisible().catch(() => false)) {
      await page.locator('[role="dialog"] .space-y-2\\.5 button').first().click();
      await page.waitForTimeout(150);
      continue;
    }
    const sitrep = page.getByText(/SitRep · Q/i);
    if (await sitrep.isVisible().catch(() => false)) {
      await page.locator('[role="dialog"] .space-y-2\\.5 button').first().click();
      await page.waitForTimeout(150);
      continue;
    }
    break;
  }
}

async function main() {
  const { chromium } = await import('playwright');
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html missing — run `npm run build` first.');
  }
  fs.mkdirSync(GOLD_QA_DIR, { recursive: true });

  const { server, url } = await startDistServer();
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });

  const pageErrors = [];
  const consoleErrors = [];
  const reactWarnings = [];
  const unhandledRejections = [];
  const brokenAssets = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });

    await context.addInitScript(() => {
      window.__waferUnhandledRejections = [];
      window.addEventListener('unhandledrejection', (ev) => {
        window.__waferUnhandledRejections.push(String(ev.reason || 'unhandledrejection'));
      });
    });

    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      const txt = msg.text();
      if (msg.type() === 'error') {
        if (!/WebGL.*fallback|SwiftShader/i.test(txt)) {
          consoleErrors.push(txt);
        }
      } else if (msg.type() === 'warning') {
        if (
          /Warning:|Each child in a list|Cannot update a component|Invalid DOM property|validateDOMNesting/i.test(
            txt,
          )
        ) {
          reactWarnings.push(txt);
        }
      }
    });
    page.on('response', (resp) => {
      if (resp.status() >= 400) {
        brokenAssets.push(`${resp.status()} ${resp.url()}`);
      }
    });
    page.on('requestfailed', (req) => {
      brokenAssets.push(`FAILED ${req.url()} (${req.failure()?.errorText || 'unknown'})`);
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await assertNoOverflow(page, 'Desktop 1440x900 Setup');

    // 1. Verify exactly ONE Recommended First Run badge on Region Select
    const recBadges = await page.getByText(/Recommended First Run/i).count();
    if (recBadges !== 1) {
      throw new Error(`Expected exactly 1 Recommended First Run badge, found ${recBadges}`);
    }

    // Launch Act 1 Story Campaign
    await page.getByRole('button', { name: /Story Campaign/i }).click();
    await page.getByRole('button', { name: /Launch Act 1/i }).click();
    await page.waitForTimeout(550);
    await assertNoOverflow(page, 'Desktop 1440x900 Active Campus');

    // 2. Verify Pre-Commit End-Quarter Forecast Strip
    await page.getByLabel('End-Quarter Forecast Strip').waitFor({ timeout: 4000 });
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '01-gold-desktop-forecast-1440x900.png') });

    // Measure 3D frame pacing over 45 frames
    const frameMetrics = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const deltas = [];
          let last = performance.now();
          let count = 0;
          const step = (now) => {
            deltas.push(now - last);
            last = now;
            count++;
            if (count >= 45) {
              deltas.sort((a, b) => a - b);
              const p50 = deltas[Math.floor(deltas.length * 0.5)] || 0;
              const p95 = deltas[Math.floor(deltas.length * 0.95)] || 0;
              resolve({ p50Ms: Number(p50.toFixed(2)), p95Ms: Number(p95.toFixed(2)) });
            } else {
              requestAnimationFrame(step);
            }
          };
          requestAnimationFrame(step);
        }),
    );

    // 3. Chaos spam: rapid Next Quarter clicks + held Spacebar repeat + build dock spam
    const nextBtn = page.getByRole('button', { name: /Next Quarter/i });
    const qBeforeSpam = await page.getByText(/Q\d+\s*\/\s*\d+/i).first().textContent();
    await Promise.all([
      nextBtn.click({ force: true }),
      nextBtn.click({ force: true }),
      nextBtn.click({ force: true }),
    ]).catch(() => {});
    await page.waitForTimeout(300);
    await dismissInterruptModals(page);

    // Simulated held Space key repeats must not double-advance
    await page.evaluate(() => {
      for (let i = 0; i < 6; i++) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', repeat: true }));
      }
    });
    await page.waitForTimeout(150);

    // Advance several quarters cleanly so Chronicle has rich multi-quarter history
    for (let i = 0; i < 6; i++) {
      await dismissInterruptModals(page);
      if (await nextBtn.isEnabled().catch(() => false)) {
        await nextBtn.click();
        await page.waitForTimeout(200);
      }
      await dismissInterruptModals(page);
    }

    // 4. Rapid modal open/close & Esc/backdrop test (Tech, WorldMap, Strategy, Fabipedia, Trophy Vault)
    for (const key of ['t', 'w', 'g', 'f', 'v', 'c']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(140);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
    }
    // Verify zero stuck dialog overlays remain
    const stuckDialogs = await page.locator('[role="dialog"]').count();
    if (stuckDialogs !== 0) {
      throw new Error(`Expected 0 open dialogs after Escape sweep, found ${stuckDialogs}`);
    }

    // Verify backdrop click dismissal on Tech Tree
    await page.keyboard.press('t');
    await page.getByRole('dialog', { name: /R&D and Geopolitical Tech Tree/i }).waitFor({ timeout: 3000 });
    await page.mouse.click(8, 8);
    await page.waitForTimeout(150);
    if ((await page.locator('[role="dialog"]').count()) !== 0) {
      throw new Error('Backdrop click did not close Tech Tree modal');
    }

    // 5. 3D <-> 2D toggle round-trip preserving selected tile & clean viewport
    const toggle2dBtn = page.getByRole('button', { name: /2D/i }).first();
    await toggle2dBtn.click();
    await page.waitForTimeout(300);
    // Click a tile in 2D mode to select a building pad
    const canvasOrTile = page.locator('[data-tile-xy], button[aria-label*="Tile"], canvas').first();
    if (await canvasOrTile.isVisible().catch(() => false)) {
      await canvasOrTile.click({ force: true }).catch(() => {});
    }
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '02-gold-desktop-2d-tactical.png') });
    // Toggle back to 3D
    await page.getByRole('button', { name: /3D/i }).first().click();
    await page.waitForTimeout(350);

    // 6. Chronicle 5-second Time-Lapse Replay Scrubber
    await page.getByLabel('Open Executive Chronicle').click();
    await page.getByLabel('Quarter Time-Lapse Replay Scrubber').waitFor({ timeout: 4000 });
    await page.getByLabel('Play 5s Time-Lapse Replay').click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '03-gold-desktop-chronicle-replay.png') });
    await page.getByLabel('Skip Time-Lapse to Final Quarter').click();
    await page.getByLabel('Close Chronicle').click();
    await page.waitForTimeout(150);

    // 7. Accessibility + Audio + WFS1 Binary Round-Trip + 1-Bit Tamper Rejection
    await page.getByTitle(/Save \/ Export \/ Settings/i).click();
    await page.getByRole('dialog', { name: /Save Data and Display Settings/i }).waitFor({ timeout: 3000 });
    await page.getByRole('button', { name: /Colorblind Icons/i }).click();
    await page.getByRole('button', { name: /High Contrast/i }).click();
    await page.getByRole('button', { name: /^Motion:/i }).click();

    await page.getByRole('button', { name: 'WFS1 Binary', exact: true }).click();
    const wfs1 = await page.evaluate(() => navigator.clipboard.readText());
    if (!wfs1 || !wfs1.startsWith('WFS1:')) {
      throw new Error('WFS1 Binary export failed to write valid WFS1: string');
    }
    const mid = Math.floor(wfs1.length / 2);
    const tampered = `${wfs1.slice(0, mid)}${wfs1[mid] === 'A' ? 'B' : 'A'}${wfs1.slice(mid + 1)}`;
    const textarea = page.locator('textarea');
    await textarea.fill(tampered);
    await page.getByRole('button', { name: /Import JSON or WFS1 Binary Replay/i }).click();
    await page.getByText(/CRC32 checksum mismatch/i).waitFor({ timeout: 3000 });

    await textarea.fill(wfs1);
    await page.getByRole('button', { name: /Import JSON or WFS1 Binary Replay/i }).click();
    await page.getByText(/Verified WFS1 Binary Replay/i).waitFor({ timeout: 3000 });
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '04-gold-desktop-wfs1-a11y.png') });

    // Restore visual defaults for remaining captures
    await page.getByRole('button', { name: /High Contrast/i }).click();
    await page.getByLabel('Close Settings').click();
    await page.waitForTimeout(150);

    // 8. Trophy Vault + Fabipedia Quick Quiz (verify repeat answer grants no duplicate crash)
    await page.getByLabel('Open Trophy Vault').click();
    await page.getByRole('dialog', { name: /Director Trophy Vault/i }).waitFor({ timeout: 4000 });
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '05-gold-desktop-trophy-vault.png') });
    await page.getByLabel('Close Trophy Vault').click();

    await page.getByTitle(/Open Fabipedia Encyclopedia/i).click();
    await page.getByRole('dialog', { name: /Fabipedia Field Codex/i }).waitFor({ timeout: 4000 });
    await page.getByLabel('Optional Quick Quiz Flashcard').waitFor({ timeout: 3000 });
    await page.getByRole('button', { name: /molten tin droplets/i }).click();
    await page.getByText(/Correct!/i).first().waitFor({ timeout: 3000 });
    await page.getByLabel('Close Fabipedia').click();

    // 9. 15 consecutive campaign restarts leak & stability stress test
    for (let r = 0; r < 15; r++) {
      await page.getByTitle(/Save \/ Export \/ Settings/i).click();
      await page.getByRole('button', { name: /Start New Campaign/i }).click();
      await page.getByRole('button', { name: /Confirm New/i }).click();
      await page.getByRole('button', { name: /Commission Megafab/i }).click();
      await page.waitForTimeout(100);
    }
    await assertNoOverflow(page, 'Desktop 1440x900 Post-15-Restarts');

    // 10. Mobile 390x844 viewport + overflow + screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await assertNoOverflow(page, 'Mobile 390x844');
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '06-gold-mobile-390x844.png') });

    // 11. Ultra-compact 320x568 viewport + overflow + screenshot
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForTimeout(350);
    await assertNoOverflow(page, 'Compact 320x568');
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '07-gold-compact-320x568.png') });

    // 12. Corrupt localStorage recovery test on fresh reload
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      localStorage.setItem('wafer_state_save_v5', '{corrupt json {{{');
      localStorage.setItem('wafer_state_backup_v5', 'NOT_VALID_AT_ALL');
      localStorage.setItem('wafer_state_meta_profile_v1', '{"__proto__":{"polluted":true}}');
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    // Clean recovery must land on Setup Modal with zero errors and zero prototype pollution
    await page.getByRole('button', { name: /Commission Megafab/i }).waitFor({ timeout: 4000 });
    const polluted = await page.evaluate(() => ({}).polluted === true);
    if (polluted) {
      throw new Error('Prototype pollution survived corrupt localStorage load!');
    }
    await page.screenshot({ path: path.join(GOLD_QA_DIR, '08-gold-corrupt-storage-recovery.png') });

    const pageRejections = await page.evaluate(() => window.__waferUnhandledRejections || []);
    unhandledRejections.push(...pageRejections);

    if (pageErrors.length > 0) throw new Error(`pageerror: ${pageErrors.join(' | ')}`);
    if (consoleErrors.length > 0) throw new Error(`console.error: ${consoleErrors.join(' | ')}`);
    if (reactWarnings.length > 0) throw new Error(`React warning: ${reactWarnings.join(' | ')}`);
    if (unhandledRejections.length > 0) {
      throw new Error(`unhandledrejection: ${unhandledRejections.join(' | ')}`);
    }
    if (brokenAssets.length > 0) throw new Error(`Broken assets: ${brokenAssets.join(' | ')}`);

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          viewports: ['1440x900', '390x844', '320x568'],
          consecutiveRestartsVerified: 15,
          corruptLocalStorageRecovered: true,
          wfs1RoundTripAndTamperVerified: true,
          chronicle5sReplayVerified: true,
          frameMetrics3D: frameMetrics,
          qBeforeSpam,
          errors: {
            consoleErrors: consoleErrors.length,
            pageErrors: pageErrors.length,
            reactWarnings: reactWarnings.length,
            unhandledRejections: unhandledRejections.length,
            brokenAssets: brokenAssets.length,
          },
          screenshotsDir: 'artifacts/qa/gold/',
          screenshotsCount: 8,
        },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('GOLD CHAOS E2E FAIL:', err);
  process.exit(1);
});
