import { describe, expect, it } from 'vitest';
import {
  type BotStrategy,
  DIFFICULTY_LIST,
  REGION_LIST,
  TECH_BY_ID,
  runHeadlessCampaign,
} from '../index';

describe('Monte Carlo Balance Soak (12,000 Headless Seeded Campaigns)', () => {
  it(
    'runs 12,000 40-quarter campaigns across 4 regions x 3 difficulties x 5 distinct playstyles inside Gold Master target bands',
    () => {
      const strategies: BotStrategy[] = [
        'balanced',
        'yield_perfectionist',
        'diplomacy_defensive',
        'orbital_pioneer',
        'greedy_expansion',
      ];
      // 4 regions * 3 difficulties * 5 playstyles * 200 seeds = 12,000 games!
      const seedsPerCell = 200;

      const byRegion: Record<
        string,
        { games: number; wins: number; stdGames: number; stdWins: number; bankrupt: number; embargo: number; timeout: number }
      > = {};
      const byDifficulty: Record<string, { games: number; wins: number }> = {};
      const byStrategy: Record<string, { games: number; wins: number; spaceWins: number }> = {};
      const branchWinRepresentation: Record<'litho' | 'physics' | 'geo' | 'space', number> = {
        litho: 0,
        physics: 0,
        geo: 0,
        space: 0,
      };

      let totalGames = 0;
      let totalWins = 0;
      let totalLosses = 0;

      for (const region of REGION_LIST) {
        byRegion[region.id] = {
          games: 0,
          wins: 0,
          stdGames: 0,
          stdWins: 0,
          bankrupt: 0,
          embargo: 0,
          timeout: 0,
        };
        for (const diff of DIFFICULTY_LIST) {
          if (!byDifficulty[diff.id]) byDifficulty[diff.id] = { games: 0, wins: 0 };
          for (const strat of strategies) {
            if (!byStrategy[strat]) byStrategy[strat] = { games: 0, wins: 0, spaceWins: 0 };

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
              if (diff.id === 'standard') byRegion[region.id]!.stdGames++;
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

              const isWin =
                final.status === 'won' ||
                final.status === 'won_space' ||
                final.status === 'won_takeover';

              if (isWin) {
                totalWins++;
                byRegion[region.id]!.wins++;
                if (diff.id === 'standard') byRegion[region.id]!.stdWins++;
                byDifficulty[diff.id]!.wins++;
                byStrategy[strat]!.wins++;
                if (final.status === 'won_space') byStrategy[strat]!.spaceWins++;

                const branchesSeen = new Set<'litho' | 'physics' | 'geo' | 'space'>();
                for (const tid of final.unlockedTechs) {
                  const b = TECH_BY_ID[tid]?.branch;
                  if (b === 'litho' || b === 'physics' || b === 'geo' || b === 'space') {
                    branchesSeen.add(b);
                  }
                }
                for (const b of branchesSeen) branchWinRepresentation[b]++;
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

      const stdRates = Object.values(byRegion).map((r) => r.stdWins / r.stdGames);
      const minStdRate = Math.min(...stdRates);
      const maxStdRate = Math.max(...stdRates);
      const stdRegionalRatio = Number((maxStdRate / Math.max(0.01, minStdRate)).toFixed(3));

      // Log concise metrics table for Gold Master sign-off report auditing
      console.info(
        JSON.stringify(
          {
            totalGames,
            totalWins,
            totalLosses,
            overallWinRatePct: Number(((totalWins / totalGames) * 100).toFixed(1)),
            standardRegionalMaxMinRatio: stdRegionalRatio,
            byRegion: Object.fromEntries(
              Object.entries(byRegion).map(([k, v]) => [
                k,
                {
                  overallWinRatePct: Number(((v.wins / v.games) * 100).toFixed(1)),
                  standardWinRatePct: Number(((v.stdWins / v.stdGames) * 100).toFixed(1)),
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
                {
                  winRatePct: Number(((v.wins / v.games) * 100).toFixed(1)),
                  spaceWins: v.spaceWins,
                },
              ]),
            ),
            branchWinRepresentation,
          },
          null,
          2,
        ),
      );

      expect(totalGames).toBe(12000);
      expect(totalWins).toBeGreaterThan(1000);
      expect(totalLosses).toBeGreaterThan(1000);

      // Gold Master v1.0.0 Difficulty Target Bands: Cozy 84-90%, Standard 64-72%, Mogul 28-38%
      const cozyRate = byDifficulty.cozy!.wins / byDifficulty.cozy!.games;
      const standardRate = byDifficulty.standard!.wins / byDifficulty.standard!.games;
      const mogulRate = byDifficulty.mogul!.wins / byDifficulty.mogul!.games;
      expect(cozyRate).toBeGreaterThanOrEqual(0.84);
      expect(cozyRate).toBeLessThanOrEqual(0.9);
      expect(standardRate).toBeGreaterThanOrEqual(0.64);
      expect(standardRate).toBeLessThanOrEqual(0.72);
      expect(mogulRate).toBeGreaterThanOrEqual(0.28);
      expect(mogulRate).toBeLessThanOrEqual(0.38);

      // Asymmetric regional fairness: Standard win-rate max/min ratio <= 1.25x
      expect(minStdRate).toBeGreaterThan(0.45);
      expect(maxStdRate / minStdRate).toBeLessThanOrEqual(1.25);

      // All 4 core tech branches (litho, physics, geo, space) meaningfully represented in winning runs
      expect(branchWinRepresentation.litho).toBeGreaterThan(500);
      expect(branchWinRepresentation.physics).toBeGreaterThan(500);
      expect(branchWinRepresentation.geo).toBeGreaterThan(500);
      expect(branchWinRepresentation.space).toBeGreaterThan(300);
      expect(byStrategy.orbital_pioneer!.spaceWins).toBeGreaterThan(50);

      // Disciplined strategies outperform reckless Greedy Node-Rusher
      const balancedRate = byStrategy.balanced!.wins / byStrategy.balanced!.games;
      const greedyRate = byStrategy.greedy_expansion!.wins / byStrategy.greedy_expansion!.games;
      expect(balancedRate).toBeGreaterThan(greedyRate);
    },
    120000,
  );
});
