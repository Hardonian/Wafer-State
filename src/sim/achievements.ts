import { getMutatorModifiers } from './mutators';
import type { GameState } from './types';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'yield' | 'tech' | 'diplomacy' | 'mastery';
}

export const TOTAL_FABIPEDIA_ENTRIES = 92;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_clean_batch',
    title: 'First Clean Batch',
    description: 'Complete a quarter shipping wafers at 80% or higher yield.',
    icon: 'sparkles',
    category: 'yield',
  },
  {
    id: 'yield_perfectionist',
    title: 'Six-Sigma Whisperer',
    description: 'Reach 90% or higher wafer yield on 7nm or smaller.',
    icon: 'award',
    category: 'yield',
  },
  {
    id: 'sub_2nm_pioneer',
    title: 'Sub-2nm Pioneer',
    description: 'Unlock and switch your megafab to 2nm Backside Power.',
    icon: 'cpu',
    category: 'tech',
  },
  {
    id: 'angstrom_visionary',
    title: 'Angstrom Visionary',
    description: 'Unlock 1.4nm High-NA EUV lithography.',
    icon: 'zap',
    category: 'tech',
  },
  {
    id: 'scholar_fabipedia',
    title: 'Fabipedia Scholar',
    description: `Discover all ${TOTAL_FABIPEDIA_ENTRIES} entries in the Fabipedia encyclopedia.`,
    icon: 'book',
    category: 'mastery',
  },
  {
    id: 'quake_survivor',
    title: 'Quake Survivor',
    description: 'Weather a 6.4-magnitude seismic tremor and stay solvent 2 quarters later.',
    icon: 'shield',
    category: 'diplomacy',
  },
  {
    id: 'zero_borrowing_run',
    title: 'Zero-Borrowing Run',
    description: 'Win a campaign without ever dropping below $0M cash.',
    icon: 'banknote',
    category: 'mastery',
  },
  {
    id: 'diplomatic_shield',
    title: 'Diplomatic Shield',
    description: 'Keep Geopolitical Tension at or below 20 after Quarter 15.',
    icon: 'globe',
    category: 'diplomacy',
  },
  {
    id: 'master_architect',
    title: 'Cleanroom Architect',
    description: 'Upgrade any campus building to Tier 3.',
    icon: 'layers',
    category: 'tech',
  },
  {
    id: 'market_hegemon',
    title: 'Market Hegemon',
    description: 'Capture 45% or more global semiconductor market share.',
    icon: 'trending',
    category: 'mastery',
  },
  {
    id: 'speed_silicon',
    title: 'Rapid Tape-Out',
    description: 'Achieve Campaign Victory in 30 quarters or fewer.',
    icon: 'clock',
    category: 'mastery',
  },
  {
    id: 'ironman_victor',
    title: 'Ironman Sovereign',
    description: 'Win a campaign in the Ironman Embargo scenario.',
    icon: 'flame',
    category: 'diplomacy',
  },
  {
    id: 'daily_finisher',
    title: 'Daily Fab Benchmark',
    description: 'Complete or win a Daily Fab Challenge run.',
    icon: 'calendar',
    category: 'mastery',
  },
  {
    id: 'green_megafab',
    title: 'Closed-Loop Steward',
    description: 'Research both Closed-Loop UPW Reclaim and Dedicated Clean Microgrid.',
    icon: 'leaf',
    category: 'yield',
  },
];

export const ACHIEVEMENT_BY_ID: Record<string, AchievementDefinition> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

export function evaluateAchievements(
  state: GameState,
  alreadyUnlocked: readonly string[],
): string[] {
  const unlocked = new Set(alreadyUnlocked);
  const newlyEarned: string[] = [];

  const grant = (id: string, cond: boolean) => {
    if (cond && !unlocked.has(id)) {
      unlocked.add(id);
      newlyEarned.push(id);
    }
  };

  grant(
    'first_clean_batch',
    state.quarter >= 2 && state.yieldBreakdown.yieldPct >= 80,
  );

  const sub7Nodes = new Set(['7nm', '5nm', '3nm', '2nm', '1.4nm']);
  grant(
    'yield_perfectionist',
    sub7Nodes.has(state.activeNode) && state.yieldBreakdown.yieldPct >= 90,
  );

  grant(
    'sub_2nm_pioneer',
    state.unlockedNodes.includes('2nm') &&
      (state.activeNode === '2nm' || state.activeNode === '1.4nm'),
  );

  grant('angstrom_visionary', state.unlockedNodes.includes('1.4nm'));

  grant(
    'scholar_fabipedia',
    state.unlockedFabipedia.length >= TOTAL_FABIPEDIA_ENTRIES,
  );

  grant(
    'quake_survivor',
    state.eventHistory.includes('seismic_tremor') &&
      state.cashM > 0 &&
      state.status !== 'lost_bankrupt' &&
      state.quarter >= 4,
  );

  grant(
    'zero_borrowing_run',
    state.status === 'won' && state.lowestCashM >= 0 && !state.bridgeLoanTaken,
  );

  grant(
    'diplomatic_shield',
    state.quarter >= 15 && state.tension <= 20,
  );

  let hasTier3 = false;
  for (const row of state.grid) {
    for (const t of row) {
      if (t.building && t.building.level >= 3) hasTier3 = true;
    }
  }
  grant('master_architect', hasTier3);

  grant('market_hegemon', state.marketShare >= 45);

  grant('speed_silicon', state.status === 'won' && state.quarter <= 30);

  grant(
    'ironman_victor',
    state.status === 'won' && state.challengeMode === 'ironman_embargo',
  );

  grant(
    'daily_finisher',
    state.challengeMode === 'daily_challenge' && state.status !== 'playing',
  );

  grant(
    'green_megafab',
    state.unlockedTechs.includes('ultrapure_reclaim') &&
      state.unlockedTechs.includes('grid_microturbine'),
  );

  return newlyEarned;
}

/**
 * Computes a deterministic composite Foundry Score for Campaign / Daily Challenge leaderboards.
 */
export function computeCampaignScore(state: GameState): number {
  const nodeScoreMap: Record<string, number> = {
    '28nm': 100,
    '14nm': 240,
    '7nm': 420,
    '5nm': 640,
    '3nm': 900,
    '2nm': 1250,
    '1.4nm': 1600,
    '1.0nm': 1950,
    '0.7nm': 2350,
  };
  const nodePts = nodeScoreMap[state.activeNode] ?? 100;
  const yieldPts = Math.round(state.yieldBreakdown.yieldPct * 12);
  const sharePts = Math.round(state.marketShare * 18);
  const cashPts = Math.round(Math.max(0, state.cashM) * 0.9);
  const tensionBonus = Math.round(Math.max(0, 100 - state.tension) * 4);
  const isWin =
    state.status === 'won' ||
    state.status === 'won_space' ||
    state.status === 'won_takeover';
  const speedBonus = isWin ? Math.max(0, (41 - state.quarter) * 35) : 0;
  const streakBonus =
    (state.streaks?.bestCleanBatch ?? 0) * 14 +
    (state.streaks?.bestOnTimeTapeOut ?? 0) * 18 +
    (state.contractsCompleted ?? 0) * 35;
  const ironmanMult = state.challengeMode === 'ironman_embargo' ? 1.25 : 1.0;
  const mutMult = getMutatorModifiers(state.activeMutators).scoreMultiplier;

  return Math.round(
    (nodePts + yieldPts + sharePts + cashPts + tensionBonus + speedBonus + streakBonus) *
      ironmanMult *
      mutMult,
  );
}
