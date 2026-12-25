import type { DifficultyId } from './types';

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  tagline: string;
  startingCashMultiplier: number;
  revenueMultiplier: number;
  upkeepMultiplier: number;
  tensionGrowthMultiplier: number;
  eventFrequencyQuarters: number; // average gap between events
  defectMultiplier: number;
  bankruptcyFloorM: number; // game over if cash < floor after quarter
  rdMultiplier: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  cozy: {
    id: 'cozy',
    name: 'Cozy Sandbox',
    tagline: 'Relaxed cashflow, gentle events, focus on learning & building',
    startingCashMultiplier: 1.38,
    revenueMultiplier: 1.12,
    upkeepMultiplier: 0.88,
    tensionGrowthMultiplier: 0.72,
    eventFrequencyQuarters: 4,
    defectMultiplier: 0.9,
    bankruptcyFloorM: -60,
    rdMultiplier: 1.22,
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    tagline: 'Balanced fab physics, strategic trade-offs, true geopolitical tension',
    startingCashMultiplier: 0.88,
    revenueMultiplier: 0.82,
    upkeepMultiplier: 1.22,
    tensionGrowthMultiplier: 1.44,
    eventFrequencyQuarters: 3,
    defectMultiplier: 1.21,
    bankruptcyFloorM: -8,
    rdMultiplier: 0.85,
  },
  mogul: {
    id: 'mogul',
    name: 'Mogul',
    tagline: 'Razor margins, fierce defect physics, relentless crises',
    startingCashMultiplier: 0.8,
    revenueMultiplier: 0.82,
    upkeepMultiplier: 1.25,
    tensionGrowthMultiplier: 1.58,
    eventFrequencyQuarters: 2,
    defectMultiplier: 1.24,
    bankruptcyFloorM: 0,
    rdMultiplier: 0.85,
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.cozy,
  DIFFICULTIES.standard,
  DIFFICULTIES.mogul,
];

export const VICTORY_TARGET = {
  requiredNodes: ['2nm', '1.4nm', '1.0nm', '0.7nm'] as const,
  minYieldPct: 75,
  minMarketShare: 35,
};
