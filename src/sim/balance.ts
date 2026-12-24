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
    revenueMultiplier: 1.25,
    upkeepMultiplier: 0.8,
    tensionGrowthMultiplier: 0.6,
    eventFrequencyQuarters: 4,
    defectMultiplier: 0.84,
    bankruptcyFloorM: -60,
    rdMultiplier: 1.22,
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    tagline: 'Balanced fab physics, strategic trade-offs, true geopolitical tension',
    startingCashMultiplier: 1.0,
    revenueMultiplier: 0.96,
    upkeepMultiplier: 1.04,
    tensionGrowthMultiplier: 1.08,
    eventFrequencyQuarters: 3,
    defectMultiplier: 1.04,
    bankruptcyFloorM: -20,
    rdMultiplier: 0.96,
  },
  mogul: {
    id: 'mogul',
    name: 'Mogul',
    tagline: 'Razor margins, fierce defect physics, relentless crises',
    startingCashMultiplier: 0.78,
    revenueMultiplier: 0.8,
    upkeepMultiplier: 1.26,
    tensionGrowthMultiplier: 1.65,
    eventFrequencyQuarters: 2,
    defectMultiplier: 1.28,
    bankruptcyFloorM: 0,
    rdMultiplier: 0.84,
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.cozy,
  DIFFICULTIES.standard,
  DIFFICULTIES.mogul,
];

export const VICTORY_TARGET = {
  requiredNodes: ['2nm', '1.4nm'] as const,
  minYieldPct: 75,
  minMarketShare: 35,
};
