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
    startingCashMultiplier: 1.35,
    revenueMultiplier: 1.24,
    upkeepMultiplier: 0.82,
    tensionGrowthMultiplier: 0.65,
    eventFrequencyQuarters: 4,
    defectMultiplier: 0.86,
    bankruptcyFloorM: -60,
    rdMultiplier: 1.2,
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    tagline: 'Balanced fab physics, strategic trade-offs, true geopolitical tension',
    startingCashMultiplier: 1.0,
    revenueMultiplier: 1.0,
    upkeepMultiplier: 1.0,
    tensionGrowthMultiplier: 1.0,
    eventFrequencyQuarters: 3,
    defectMultiplier: 1.0,
    bankruptcyFloorM: -20,
    rdMultiplier: 1.0,
  },
  mogul: {
    id: 'mogul',
    name: 'Mogul',
    tagline: 'Razor margins, fierce defect physics, relentless crises',
    startingCashMultiplier: 0.82,
    revenueMultiplier: 0.88,
    upkeepMultiplier: 1.18,
    tensionGrowthMultiplier: 1.38,
    eventFrequencyQuarters: 2,
    defectMultiplier: 1.18,
    bankruptcyFloorM: 0,
    rdMultiplier: 0.9,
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
