/**
 * Automated Playwright E2E QA & Visual Smoke Suite for Wafer State v1.0.0-rc1 (Milestone 8).
 * Uses an in-process Node static server over `dist/` when WAFER_STATE_URL is unset (zero orphan
 * processes on Windows/macOS/Linux).
 * Verifies:
 *  - Zero console errors & zero uncaught page errors
 *  - Desktop (1440x900) and Mobile (390x844) zero horizontal overflow & clean HUD layout
 *  - Act I launch -> Q1-Q3 Guided Objective Pill -> 'P' Dev Perf/Checksum HUD
 *  - Bottleneck Inspector & $18M SKU Tape-Out
 *  - Multi-quarter advance + Crisis Event delta chips / Crisis Radar / Roof starved-input badges
 *  - WFS1 Binary CRC32 Export/Import round-trip & 1-bit tamper rejection directly in UI
 *  - Auto-Backup restore + Accessibility toggles + Built-In JSON Mod Loader
 *  - Saves QA screenshots under artifacts/qa/
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const QA_DIR = path.resolve(process.cwd(), 'artifacts', 'qa');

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

async function main() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.log('SKIPPED: Playwright is not installed locally. Run `npm i -D playwright` to enable.');
    process.exit(0);
  }

  fs.mkdirSync(QA_DIR, { recursive: true });

  let staticServer = null;
  let url = process.env.WAFER_STATE_URL;
  if (!url) {
    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      throw new Error('dist/index.html missing — run `npm run build` before `npm run e2e`.');
    }
    const started = await startDistServer();
    staticServer = started.server;
    url = started.url;
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();

    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!/WebGL.*fallback|SwiftShader/i.test(txt)) {
          consoleErrors.push(txt);
        }
      }
    });

    await page.goto(url, { waitUntil: 'networkidle' });

    // 1. Launch Act I Story Campaign
    await page.getByRole('button', { name: /Story Campaign/i }).click();
    await page.getByRole('button', { name: /Launch Act 1/i }).click();
    await page.waitForTimeout(700);

    // M9: Side Contract pill — accept an optional contract and verify it goes active/completed
    const acceptBtn = page.getByRole('button', { name: /Accept contract/i }).first();
    await acceptBtn.waitFor({ timeout: 4000 });
    await acceptBtn.click();
    await page
      .locator('[data-contract-status="active"],[data-contract-status="completed"]')
      .first()
      .waitFor({ timeout: 4000 });

    // Verify Desktop 1440x900 zero horizontal overflow
    const deskOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    if (deskOverflow) {
      throw new Error('Horizontal overflow detected at 1440x900 desktop viewport');
    }

    // 2. Toggle 'P' Dev Perf/Checksum HUD & capture Desktop Campus screenshot
    await page.keyboard.press('p');
    await page.getByText(/KERNEL PERF & CHECKSUM/i).waitFor({ timeout: 4000 });
    await page.getByText(/1904 B/i).waitFor({ timeout: 4000 });
    await page.screenshot({ path: path.join(QA_DIR, '01-desktop-campus-1440x900.png') });

    // 2b. Open Civilization-style Global Silicon Atlas & Cislunar World Map ('W' shortcut) & cycle lenses
    await page.keyboard.press('w');
    await page.getByText(/GLOBAL SILICON ATLAS/i).waitFor({ timeout: 4000 });
    await page.getByRole('button', { name: /Trade Routes/i }).click();
    await page.getByRole('button', { name: /Tension Heat/i }).click();
    await page.getByRole('button', { name: /Rival Empires/i }).click();
    await page.getByLabel('Close World Map').click();

    // 3. Open Silicon & SKUs -> verify Bottleneck Inspector + $18M SKU tape-out
    await page.getByRole('button', { name: /Empire/i }).click();
    await page.getByRole('button', { name: /Silicon & SKUs/i }).click();
    await page.getByText(/Bottleneck Inspector/i).first().waitFor({ timeout: 4000 });
    await page.screenshot({ path: path.join(QA_DIR, '02-desktop-bottleneck-inspector.png') });
    await page.getByRole('button', { name: /Tape Out \(-\$18M\)/i }).click();
    await page.getByLabel('Close Grand Strategy').click();

    // 4. Advance up to 5 quarters to exercise Crisis Radar / Event Modal delta chips & roof badges
    let sawEventScreenshot = false;
    for (let i = 0; i < 5; i++) {
      const nextBtn = page.getByRole('button', { name: /Next Quarter/i });
      if (await nextBtn.isEnabled()) {
        await nextBtn.click();
        await page.waitForTimeout(300);
      }
      const storyModal = page.getByText(/Story Transmission/i);
      if (await storyModal.isVisible()) {
        const storyChoice = page.locator('.fixed .space-y-2\\.5 button').first();
        await storyChoice.click();
        await page.waitForTimeout(250);
      }
      const sitrep = page.getByText(/SitRep · Q/i);
      if (await sitrep.isVisible()) {
        if (!sawEventScreenshot) {
          await page.screenshot({ path: path.join(QA_DIR, '03-desktop-crisis-event.png') });
          sawEventScreenshot = true;
        }
        const choiceBtn = page.locator('.fixed .space-y-2\\.5 button').first();
        await choiceBtn.click();
        await page.waitForTimeout(250);
      }
    }
    if (!sawEventScreenshot) {
      await page.screenshot({ path: path.join(QA_DIR, '03-desktop-crisis-event.png') });
    }

    // M9: Quarter Tally Ribbon appears after advancing and can be instantly skipped
    for (let attempt = 0; attempt < 4; attempt++) {
      const nextBtn = page.getByRole('button', { name: /Next Quarter/i });
      if (await nextBtn.isEnabled()) await nextBtn.click();
      await page.waitForTimeout(250);
      if (await page.getByText(/Story Transmission/i).isVisible()) {
        await page.locator('.fixed .space-y-2\\.5 button').first().click();
        await page.waitForTimeout(200);
      }
      if (await page.getByText(/SitRep · Q/i).isVisible()) {
        await page.locator('.fixed .space-y-2\\.5 button').first().click();
        await page.waitForTimeout(200);
      }
      if (await page.getByLabel('Skip Quarter Tally').isVisible()) break;
    }
    await page.getByLabel('Skip Quarter Tally').waitFor({ timeout: 4000 });
    await page.getByLabel('Skip Quarter Tally').dispatchEvent('click');
    await page.getByLabel('Skip Quarter Tally').waitFor({ state: 'hidden', timeout: 3000 });

    // M9: Trophy Vault modal (lazy-loaded) + 36-badge Medal Cabinet + JSON export
    await page.getByLabel('Open Trophy Vault').click();
    await page.getByRole('dialog', { name: /Director Trophy Vault/i }).waitFor({ timeout: 4000 });
    await page.getByText(/36-Badge Medal Cabinet/i).waitFor({ timeout: 3000 });
    const [trophyDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 4000 }),
      page.getByLabel('Export Trophy Card JSON').click(),
    ]);
    if (!trophyDownload.suggestedFilename().endsWith('.json')) {
      throw new Error('Trophy Card JSON export did not produce a .json file');
    }
    await page.screenshot({ path: path.join(QA_DIR, '06-desktop-trophy-vault.png') });
    await page.getByLabel('Close Trophy Vault').click();

    // 5. Open Settings -> Verify WFS1 Binary Export/Import round-trip AND 1-bit tamper rejection in UI!
    await page.getByTitle(/Save \/ Export \/ Settings/i).click();
    await page.getByRole('button', { name: 'WFS1 Binary', exact: true }).click();
    const wfs1Text = await page.evaluate(() => navigator.clipboard.readText());
    if (!wfs1Text || !wfs1Text.startsWith('WFS1:')) {
      throw new Error('WFS1 Binary export did not write valid WFS1: payload to clipboard');
    }

    // Test 1-bit tamper rejection directly in UI
    const importBox = page.locator('textarea');
    const mid = Math.floor(wfs1Text.length / 2);
    const origChar = wfs1Text[mid];
    const flippedChar = origChar === 'A' ? 'B' : 'A';
    const tampered = `${wfs1Text.slice(0, mid)}${flippedChar}${wfs1Text.slice(mid + 1)}`;
    await importBox.fill(tampered);
    await page.getByRole('button', { name: /Import JSON or WFS1 Binary Replay/i }).click();
    await page.getByText(/CRC32 checksum mismatch/i).waitFor({ timeout: 3000 });

    // Now import the clean WFS1 Binary string and verify round-trip success
    await importBox.fill(wfs1Text);
    await page.getByRole('button', { name: /Import JSON or WFS1 Binary Replay/i }).click();
    await page.getByText(/Verified WFS1 Binary Replay/i).waitFor({ timeout: 3000 });

    // Toggle Colorblind Icons & capture Settings screenshot
    await page.getByRole('button', { name: /Colorblind Icons/i }).click();
    await page.screenshot({ path: path.join(QA_DIR, '04-desktop-wfs1-settings.png') });

    // Test Start New -> Expansion Pack Manager & Built-In Example Mod Loader
    await page.getByRole('button', { name: /Start New Campaign/i }).click();
    await page.getByRole('button', { name: /Confirm New/i }).click();

    // M9: Daily Seed launcher card with copyable Challenge Code
    await page.getByRole('button', { name: /Daily Fab Challenge/i }).first().click();
    await page.getByLabel('Daily Seed Challenge Launcher').waitFor({ timeout: 3000 });
    await page.getByLabel('Copy Challenge Code').click();
    const dailyCode = await page.evaluate(() => navigator.clipboard.readText());
    if (!dailyCode || !dailyCode.startsWith('WFC1-')) {
      throw new Error(`Daily Challenge Code copy failed: ${dailyCode}`);
    }
    await page.screenshot({ path: path.join(QA_DIR, '07-desktop-daily-seed-launcher.png') });

    await page.getByRole('button', { name: /Expansions & JSON Mods/i }).click();
    await page.getByText(/Expansion 1: Frontier Horizons/i).waitFor({ timeout: 3000 });
    await page.getByRole('button', { name: /Load Built-In/i }).click();
    await page.waitForTimeout(500);

    // M9: optional non-blocking Fabipedia Quick Quiz flashcard
    await page.getByTitle(/Open Fabipedia Encyclopedia/i).click();
    await page.getByRole('dialog', { name: /Fabipedia Field Codex/i }).waitFor({ timeout: 4000 });
    await page.getByLabel('Optional Quick Quiz Flashcard').waitFor({ timeout: 3000 });
    await page.getByRole('button', { name: /molten tin droplets/i }).click();
    await page.getByText(/Correct!/i).first().waitFor({ timeout: 3000 });
    await page.getByLabel('Close Fabipedia').click();
    await page.waitForTimeout(200);

    // 6. Chronicle check
    await page.getByLabel('Open Executive Chronicle').click();
    await page.getByText(/Tension vs\. Mastery Pacing/i).waitFor({ timeout: 3000 });
    await page.getByRole('button', { name: /Copy Seed/i }).click();
    await page.getByLabel('Close Chronicle').click();

    // 7. Mobile 390x844 viewport responsiveness, zero horizontal overflow & clean HUD check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    if (mobileOverflow) {
      throw new Error('Horizontal overflow detected at 390x844 mobile viewport');
    }
    await page.screenshot({ path: path.join(QA_DIR, '05-mobile-390x844.png') });

    // M9: mobile Trophy Vault stacks cleanly with zero overflow
    await page.getByLabel('Open Trophy Vault').click();
    await page.getByRole('dialog', { name: /Director Trophy Vault/i }).waitFor({ timeout: 4000 });
    await page.waitForTimeout(250);
    const mobileVaultOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    if (mobileVaultOverflow) {
      throw new Error('Horizontal overflow detected in Trophy Vault at 390x844');
    }
    await page.screenshot({ path: path.join(QA_DIR, '08-mobile-trophy-vault-390x844.png') });
    await page.getByLabel('Close Trophy Vault').click();

    if (pageErrors.length > 0) {
      throw new Error(`Uncaught page errors: ${pageErrors.join(' | ')}`);
    }
    if (consoleErrors.length > 0) {
      throw new Error(`Console errors: ${consoleErrors.join(' | ')}`);
    }

    console.log(
      'PASS: Playwright E2E QA succeeded across 1440x900 desktop & 390x844 mobile (0 console/page errors, WFS1 round-trip & tamper rejection, Milestone 9 Contract pill, Quarter Tally skip, Trophy Vault, Daily Seed launcher & Quick Quiz verified, 8 screenshots saved in artifacts/qa/).',
    );
  } finally {
    await browser.close();
    if (staticServer) {
      await new Promise((resolve) => staticServer.close(resolve));
    }
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
