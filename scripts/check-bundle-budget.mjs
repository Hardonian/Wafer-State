/**
 * Strict gzipped bundle-size budget & offline-first CSP asset verifier for Wafer State RC1.
 * Fails release verification if any chunk exceeds its gzip budget or references an external CDN URL.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

// Strict gzip budgets (in KiB) for Web/PWA, Steam (Tauri), and Android (Capacitor)
const GZIP_BUDGETS_KIB = {
  // Milestone 9: 75 -> 82 KiB for streak/contract/mutator/nemesis/daily-seed sim logic (profile+medals split out below)
  'sim-engine': 82,
  'meta-profile': 12,
  'fabipedia-quiz': 20,
  'game-data': 40,
  'render-engine': 35,
  index: 65,
  'react-vendor': 90,
  'three-vendor': 165,
  css: 20,
};

function main() {
  if (!fs.existsSync(ASSETS_DIR)) {
    console.error('FAIL: dist/assets not found. Run `npm run build` first.');
    process.exit(1);
  }

  const files = fs.readdirSync(ASSETS_DIR);
  const results = [];
  const failures = [];

  for (const file of files) {
    const full = path.join(ASSETS_DIR, file);
    const buf = fs.readFileSync(full);
    const gzipBytes = zlib.gzipSync(buf, { level: 9 }).length;
    const rawKiB = buf.length / 1024;
    const gzipKiB = gzipBytes / 1024;

    let budgetKey = null;
    if (file.endsWith('.css')) budgetKey = 'css';
    else if (file.startsWith('sim-engine-')) budgetKey = 'sim-engine';
    else if (file.startsWith('sim-gamification-')) budgetKey = 'sim-gamification';
    else if (file.startsWith('meta-profile-')) budgetKey = 'meta-profile';
    else if (file.startsWith('fabipedia-quiz-')) budgetKey = 'fabipedia-quiz';
    else if (file.startsWith('game-data-')) budgetKey = 'game-data';
    else if (file.startsWith('render-engine-')) budgetKey = 'render-engine';
    else if (file.startsWith('react-vendor-')) budgetKey = 'react-vendor';
    else if (file.startsWith('three-vendor-')) budgetKey = 'three-vendor';
    else if (file.startsWith('index-') && file.endsWith('.js')) budgetKey = 'index';

    const limitKiB = budgetKey ? GZIP_BUDGETS_KIB[budgetKey] : 200;
    const ok = gzipKiB <= limitKiB;
    results.push({
      file,
      bucket: budgetKey ?? 'other',
      rawKiB: Number(rawKiB.toFixed(2)),
      gzipKiB: Number(gzipKiB.toFixed(2)),
      budgetKiB: limitKiB,
      status: ok ? 'PASS' : 'OVER_BUDGET',
    });
    if (!ok) {
      failures.push(`${file}: ${gzipKiB.toFixed(2)} KiB gzip > ${limitKiB} KiB budget`);
    }

    // Offline-first CDN check on app chunks (ignore vendor license comments in three/react)
    if (
      budgetKey === 'index' ||
      budgetKey === 'sim-engine' ||
      budgetKey === 'game-data' ||
      budgetKey === 'render-engine' ||
      budgetKey === 'css'
    ) {
      const text = buf.toString('utf8');
      const externalCdnMatch = text.match(/https?:\/\/(cdn\.|fonts\.googleapis\.|unpkg\.|jsdelivr\.|cdnjs\.)/i);
      if (externalCdnMatch) {
        failures.push(`${file}: external CDN URL detected (${externalCdnMatch[0]})`);
      }
    }
  }

  // Check dist/index.html for zero external script/font links
  const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  if (/https?:\/\//i.test(indexHtml)) {
    failures.push('dist/index.html contains external http(s):// link');
  }

  console.log('=== Wafer State RC1 Bundle Budget Report ===');
  for (const r of results) {
    console.log(
      `  [${r.status}] ${r.file.padEnd(32)} raw=${String(r.rawKiB).padStart(6)} KiB | gzip=${String(r.gzipKiB).padStart(6)} KiB / ${r.budgetKiB} KiB`,
    );
  }

  if (failures.length > 0) {
    console.error('\nFAILURES:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  const totalGzipKiB = results.reduce((sum, r) => sum + r.gzipKiB, 0);
  console.log(`\nPASS: All ${results.length} bundle assets within gzip budget (total ${totalGzipKiB.toFixed(2)} KiB gzip, 0 external CDNs).`);
}

main();
