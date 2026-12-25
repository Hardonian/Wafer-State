/**
 * Captures high-resolution, late-game showcase renderings directly from the live production
 * build (`dist/`) + deterministic simulation saves (`src/sim/index.ts`) for README & release.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer as createViteServer } from 'vite';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const MEDIA_DIR = path.resolve(process.cwd(), 'docs', 'media');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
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

function buildShowcaseState(sim, {
  regionId,
  campaignId = 'freeplay',
  seed,
  techs = [],
  quarters = 16,
  leaveEmptyCenter = false,
}) {
  let s = sim.createInitialState({
    regionId,
    difficulty: 'standard',
    campaignId,
    seed,
    enabledExpansions: ['exp1_frontier'],
  });

  // Utilities-first balanced megafab grid (~26-28 buildings) so Power, UPW, Cooling & Cleanroom stay green!
  const balancedLayout = [
    // Row 0: heavy utility spine along north edge
    [1, 0, 'power_substation'],
    [2, 0, 'upw_plant'],
    [3, 0, 'cooling_tower'],
    [4, 0, 'power_substation'],
    [5, 0, 'upw_plant'],
    [6, 0, 'cooling_tower'],
    // Row 1-2: core lithography & cleanroom bays surrounded by coolers & filtration
    [0, 1, 'power_substation'],
    [1, 1, 'cooling_tower'],
    [2, 1, 'cleanroom_hepa'],
    [3, 1, 'litho_bay'],
    [4, 1, 'cooling_tower'],
    [5, 1, 'cleanroom_hepa'],
    [6, 1, 'rd_lab'],
    [7, 1, 'power_substation'],
    // Row 2
    [0, 2, 'upw_plant'],
    [1, 2, 'upw_plant'],
    [2, 2, 'litho_bay'],
    [3, 2, 'cleanroom_hepa'],
    [4, 2, 'packaging_fab'],
    [5, 2, 'metrology_lab'],
    [6, 2, 'rd_lab'],
    [7, 2, 'upw_plant'],
    // Row 3: south expansion corridor & diplomacy
    [1, 3, 'power_substation'],
    [2, 3, 'cooling_tower'],
    [3, 3, 'metrology_lab'],
    ...(leaveEmptyCenter ? [] : [[4, 3, 'cleanroom_hepa']]),
    [5, 3, 'talent_campus'],
    [6, 3, 'trade_embassy'],
    // Row 4: extra support utilities
    [1, 4, 'upw_plant'],
    [2, 4, 'power_substation'],
    [3, 4, 'cooling_tower'],
  ];

  // Progressively unlock tech + grow campus across quarters so Chronicle sparklines climb cleanly!
  const techsPerStep = Math.max(1, Math.ceil(techs.length / Math.max(1, quarters - 2)));
  let techCursor = 0;

  for (let i = 0; i < quarters; i++) {
    s = { ...s, cashM: Math.max(s.cashM, 750), rdPoints: Math.max(s.rdPoints, 450) };

    // Place a batch of buildings each early quarter so grid grows organically
    const startIdx = Math.floor((i * balancedLayout.length) / Math.min(6, quarters));
    const endIdx = i < 6 ? Math.floor(((i + 1) * balancedLayout.length) / Math.min(6, quarters)) : balancedLayout.length;
    for (let k = startIdx; k < Math.min(endIdx, balancedLayout.length); k++) {
      const [x, y, type] = balancedLayout[k];
      if (!s.grid[y]?.[x]?.building) {
        const p = sim.placeBuilding(s, x, y, type);
        if (p.ok) s = p.state;
      }
    }

    // Upgrade utilities & core bays steadily
    if (i >= 2) {
      for (const [x, y] of balancedLayout) {
        const b = s.grid[y]?.[x]?.building;
        if (!b) continue;
        if (b.level < 2 || (i >= 6 && b.level < 3 && b.type !== 'litho_bay')) {
          const u = sim.upgradeBuilding(s, x, y);
          if (u.ok) s = u.state;
        } else if (i >= 8 && b.level < 3) {
          const u = sim.upgradeBuilding(s, x, y);
          if (u.ok) s = u.state;
        }
      }
    }

    // Unlock up to `techsPerStep` techs smoothly per quarter
    for (let t = 0; t < techsPerStep && techCursor < techs.length; t++, techCursor++) {
      const res = sim.researchTech(s, techs[techCursor]);
      if (res.ok) s = res.state;
    }

    if (i === 4) {
      s = sim.launchNewSku(s, {
        computeClass: 'datacenter_gpu',
        codename: 'Helios-X9 Ultra',
        layout: 'chiplet_3d',
        memoryTier: 'hbm3e_class',
        tdpWatts: 380,
        clockBoostPct: 4,
        msrpMultiplier: 1.0,
      }).state;
    }

    if (s.pendingEvent) s = sim.resolveEvent(s, 0).state;
    if (s.pendingStoryBeatId) s = sim.resolveStoryBeat(s, s.pendingStoryBeatId, 0).state;
    if (s.status !== 'playing') break;

    s = sim.advanceQuarter(s);

    if (s.pendingEvent) s = sim.resolveEvent(s, 0).state;
    if (s.pendingStoryBeatId) s = sim.resolveStoryBeat(s, s.pendingStoryBeatId, 0).state;
  }

  // Ensure crisp clean-batch celebration lighting & positive market presence
  s = {
    ...s,
    pendingEvent: null,
    pendingStoryBeatId: null,
    quarterTally: null,
    status: 'playing',
    activeWeather: 'clear',
    tension: Math.min(s.tension, 28),
    streaks: { ...s.streaks, cleanBatch: 4 },
  };
  return s;
}

async function loadSaveIntoPage(page, url, sim, state) {
  const envelopeJson = sim.serializeSave(state, sim.createDefaultProfile());
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(
    ([key, val]) => {
      localStorage.setItem(key, val);
    },
    [sim.STORAGE_KEY_SAVE, envelopeJson],
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const resumeBtn = page.getByRole('button', { name: /Resume|Continue/i }).first();
  if (await resumeBtn.isVisible().catch(() => false)) {
    await resumeBtn.click().catch(() => {});
  }
  await page.waitForTimeout(900);
}

/** Smoothly orbits camera downward to tilt horizon/skyline/aurora/Earthrise into view */
async function orbitHorizon(page, dx = 18, dy = -68) {
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  if (!box) return;
  const cx = box.x + box.width * 0.5;
  const cy = box.y + box.height * 0.55;
  await page.mouse.move(cx, cy);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(cx + dx, cy + dy, { steps: 12 });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(450);
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html missing — run `npm run build` first.');
  }
  fs.mkdirSync(MEDIA_DIR, { recursive: true });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  const { server, url } = await startDistServer();
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });

  try {
    const sim = await vite.ssrLoadModule('/src/sim/index.ts');

    const pacificRich = buildShowcaseState(sim, {
      regionId: 'pacific-island',
      seed: 1001,
      techs: [
        'regional_grants',
        'closed_loop_upw',
        'iso1_airflow',
        'node_14nm',
        'node_7nm',
        'direct_liquid_cool',
        'dual_source_gases',
        'node_5nm',
        'dedicated_microgrid',
        'ai_defect_analytics',
        'hybrid_bond_3d',
        'node_3nm',
        'node_2nm',
        'space_leo_sat',
      ],
      quarters: 16,
    });

    const hydroAurora = buildShowcaseState(sim, {
      regionId: 'northern-hydro',
      seed: 2048,
      techs: [
        'regional_grants',
        'closed_loop_upw',
        'iso1_airflow',
        'node_14nm',
        'direct_liquid_cool',
        'node_7nm',
        'dual_source_gases',
        'node_5nm',
        'dedicated_microgrid',
      ],
      quarters: 14,
    });

    const lunarColony = buildShowcaseState(sim, {
      regionId: 'lunar-ridge',
      campaignId: 'act5_lunar_frontier',
      seed: 5050,
      techs: [
        'regional_grants',
        'closed_loop_upw',
        'iso1_airflow',
        'node_14nm',
        'node_7nm',
        'direct_liquid_cool',
        'node_5nm',
        'dedicated_microgrid',
        'node_3nm',
        'node_2nm',
        'node_1_4nm',
        'space_leo_sat',
        'frontier_photonics_1nm',
        'frontier_lunar_regolith',
        'frontier_cryo_quantum_0_7nm',
      ],
      quarters: 14,
    });

    const desertSynergy = buildShowcaseState(sim, {
      regionId: 'desert-subsidy',
      seed: 3099,
      techs: [
        'regional_grants',
        'closed_loop_upw',
        'iso1_airflow',
        'node_14nm',
        'direct_liquid_cool',
        'node_7nm',
        'dedicated_microgrid',
      ],
      quarters: 10,
      leaveEmptyCenter: true,
    });

    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1.5,
    });
    const page = await desktopCtx.newPage();

    // 1. render-01-metropolis-3d.png (Pacific High-Yield Clean-Batch Gold Megafab + Forecast Strip)
    await loadSaveIntoPage(page, url, sim, pacificRich);
    await page.getByRole('button', { name: /Cine/i }).click();
    await page.waitForTimeout(700);
    await orbitHorizon(page, -20, -32);
    await page.screenshot({ path: path.join(MEDIA_DIR, 'render-01-metropolis-3d.png') });
    console.log('Saved render-01-metropolis-3d.png | Yield:', pacificRich.yieldBreakdown.yieldPct);

    // 2. render-07-photo-mode-megafab.png (Clean Fullscreen Photo Mode Megafab Showcase)
    await page.getByRole('button', { name: /Photo/i }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(MEDIA_DIR, 'render-07-photo-mode-megafab.png') });
    console.log('Saved render-07-photo-mode-megafab.png');

    // 3. render-10-chronicle-replay.png (Chronicle 5s Time-Lapse Replay with rising curve)
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await page.keyboard.press('c');
    await page.waitForTimeout(500);
    const replayBtn = page.getByRole('button', { name: /Replay 5s/i });
    if (await replayBtn.isVisible().catch(() => false)) {
      await replayBtn.click();
      await page.waitForTimeout(2400);
    }
    await page.screenshot({ path: path.join(MEDIA_DIR, 'render-10-chronicle-replay.png') });
    console.log('Saved render-10-chronicle-replay.png');
    await page.keyboard.press('Escape');

    // 4. render-08-aurora-hydro-3d.png (Northern Hydro Boreal Aurora + Thermal Heat Gradient)
    await loadSaveIntoPage(page, url, sim, hydroAurora);
    await page.getByRole('button', { name: /Cine/i }).click();
    await page.getByRole('button', { name: /Heat/i }).click();
    await page.waitForTimeout(600);
    await orbitHorizon(page, 25, -75);
    await page.screenshot({ path: path.join(MEDIA_DIR, 'render-08-aurora-hydro-3d.png') });
    console.log('Saved render-08-aurora-hydro-3d.png | Yield:', hydroAurora.yieldBreakdown.yieldPct);

    // 5. render-03-lunar-cityscape.png (Act V Lunar Colony + Photo-clean tilted Earthrise framing)
    await loadSaveIntoPage(page, url, sim, lunarColony);
    await page.getByRole('button', { name: /Cine/i }).click();
    await page.waitForTimeout(600);
    await orbitHorizon(page, 0, -68);
    await page.screenshot({ path: path.join(MEDIA_DIR, 'render-03-lunar-cityscape.png') });
    console.log('Saved render-03-lunar-cityscape.png | Yield:', lunarColony.yieldBreakdown.yieldPct);

    // 6. render-09-desert-solar-synergy.png (Desert Solar Arcology + Live Ghost Synergy Arcs + Deltas)
    await loadSaveIntoPage(page, url, sim, desertSynergy);
    await page.getByRole('button', { name: /Dust Zapper/i }).first().click();
    await page.waitForTimeout(300);
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (box) {
      // Scan south/center open pads until hover tooltip shows '+Synergy' / 'MW' pre-build delta
      for (const [fx, fy] of [
        [0.52, 0.62],
        [0.48, 0.65],
        [0.56, 0.68],
        [0.60, 0.64],
        [0.45, 0.70],
      ]) {
        await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
        await page.waitForTimeout(260);
        const foundDelta = await page.evaluate(() =>
          document.body.innerText.includes('Synergy') || document.body.innerText.includes('MW |'),
        );
        if (foundDelta) break;
      }
      await page.waitForTimeout(300);
    }
    await page.screenshot({ path: path.join(MEDIA_DIR, 'render-09-desert-solar-synergy.png') });
    console.log('Saved render-09-desert-solar-synergy.png');
    await desktopCtx.close();

    // 7. render-06-mobile-portrait.png (Mobile Portrait 390x844 on populated Pacific Megafab)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
    });
    const mPage = await mobileCtx.newPage();
    await loadSaveIntoPage(mPage, url, sim, pacificRich);
    await mPage.getByRole('button', { name: /Cine/i }).click();
    await mPage.waitForTimeout(800);
    await mPage.screenshot({ path: path.join(MEDIA_DIR, 'render-06-mobile-portrait.png') });
    console.log('Saved render-06-mobile-portrait.png');
    await mobileCtx.close();

    console.log('SUCCESS: All refined showcase media renders captured in docs/media/.');
  } finally {
    await browser.close();
    server.close();
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
