import { describe, expect, it } from 'vitest';
import {
  type BotStrategy,
  DIFFICULTY_LIST,
  REGION_LIST,
  runHeadlessCampaign,
} from '../index';

describe('Monte Carlo Balance Soak (10,000+ Headless Seeded Campaigns)', () => {
  it(
    'runs 10,080 40-quarter campaigns across all 4 regions x 3 difficulties x 3 strategies with zero NaN/Infinity/crashes',
    () => {
      const strategies: BotStrategy[] = [
        'balanced',
        'greedy_expansion',
        'diplomacy_defensive',
      ];
      // 4 regions * 3 difficulties * 3 strategies * 280 seeds = 10,080 games!
      const seedsPerCell = 280;

      const byRegion: Record<string, { games: number; wins: number; bankrupt: number; embargo: number; timeout: number }> = {};
      const byDifficulty: Record<string, { games: number; wins: number }> = {};
      const byStrategy: Record<string, { games: number; wins: number }> = {};

      let totalGames = 0;
      let totalWins = 0;
      let totalLosses = 0;

      for (const region of REGION_LIST) {
        byRegion[region.id] = { games: 0, wins: 0, bankrupt: 0, embargo: 0, timeout: 0 };
        for (const diff of DIFFICULTY_LIST) {
          if (!byDifficulty[diff.id]) byDifficulty[diff.id] = { games: 0, wins: 0 };
          for (const strat of strategies) {
            if (!byStrategy[strat]) byStrategy[strat] = { games: 0, wins: 0 };

            for (let i = 0; i < seedsPerCell; i++) {
              const seed = 10000 + totalGames * 31 + i;
              const final = runHeadlessCampaign({
                regionId: region.id,
                difficulty: diff.id,
                seed,
                strategy: strat,
              });

              totalGames++;
              byRegion[region.id]!.games++;
              byDifficulty[diff.id]!.games++;
              byStrategy[strat]!.games++;

              // Hard numerical integrity assertions
              expect(Number.isFinite(final.cashM)).toBe(true);
              expect(Number.isFinite(final.yieldBreakdown.yieldPct)).toBe(true);
              expect(Number.isFinite(final.tension)).toBe(true);
              expect(Number.isFinite(final.marketShare)).toBe(true);
              expect(Number.isFinite(final.rdPoints)).toBe(true);
              expect(final.tension).toBeGreaterThanOrEqual(0);
              expect(final.tension).toBeLessThanOrEqual(100);
              expect(final.yieldBreakdown.yieldPct).toBeGreaterThanOrEqual(0);
              expect(final.yieldBreakdown.yieldPct).toBeLessThanOrEqual(100);
              expect(final.status).not.toBe('playing');

              if (final.status === 'won') {
                totalWins++;
                byRegion[region.id]!.wins++;
                byDifficulty[diff.id]!.wins++;
                byStrategy[strat]!.wins++;
              } else {
                totalLosses++;
                if (final.status === 'lost_bankrupt') byRegion[region.id]!.bankrupt++;
                if (final.status === 'lost_embargo') byRegion[region.id]!.embargo++;
                if (final.status === 'lost_timeout') byRegion[region.id]!.timeout++;
              }
            }
          }
        }
      }

      // Log concise metrics table for balance report auditing
      console.info(
        JSON.stringify(
          {
            totalGames,
            totalWins,
            totalLosses,
            overallWinRatePct: Number(((totalWins / totalGames) * 100).toFixed(1)),
            byRegion: Object.fromEntries(
              Object.entries(byRegion).map(([k, v]) => [
                k,
                {
                  winRatePct: Number(((v.wins / v.games) * 100).toFixed(1)),
                  bankrupt: v.bankrupt,
                  embargo: v.embargo,
                  timeout: v.timeout,
                },
              ]),
            ),
            byDifficulty: Object.fromEntries(
              Object.entries(byDifficulty).map(([k, v]) => [
                k,
                { winRatePct: Number(((v.wins / v.games) * 100).toFixed(1)) },
              ]),
            ),
            byStrategy: Object.fromEntries(
              Object.entries(byStrategy).map(([k, v]) => [
                k,
                { winRatePct: Number(((v.wins / v.games) * 100).toFixed(1)) },
              ]),
            ),
          },
          null,
          2,
        ),
      );

      expect(totalGames).toBe(10080);
      // Non-trivial win/loss spread across all difficulties and strategies
      expect(totalWins).toBeGreaterThan(500);
      expect(totalLosses).toBeGreaterThan(500);

      // Cozy should be significantly easier than Mogul
      const cozyRate = byDifficulty.cozy!.wins / byDifficulty.cozy!.games;
      const mogulRate = byDifficulty.mogul!.wins / byDifficulty.mogul!.games;
      expect(cozyRate).toBeGreaterThan(mogulRate);

      // Balanced strategy should outperform reckless Greedy Node-Rusher
      const balancedRate = byStrategy.balanced!.wins / byStrategy.balanced!.games;
      const greedyRate = byStrategy.greedy_expansion!.wins / byStrategy.greedy_expansion!.games;
      expect(balancedRate).toBeGreaterThan(greedyRate);

      // No single region dominates > 2x another region
      const regionRates = Object.values(byRegion).map((r) => r.wins / r.games);
      const minRegionRate = Math.min(...regionRates);
      const maxRegionRate = Math.max(...regionRates);
      expect(minRegionRate).toBeGreaterThan(0.05);
      expect(maxRegionRate / minRegionRate).toBeLessThan(2.0);
    },
    30000,
  );
});
