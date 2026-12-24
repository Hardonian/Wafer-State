import { normalizeSeed } from './prng';
import type { DifficultyId, RegionId } from './types';

export type ChallengeModeId = 'standard_campaign' | 'daily_challenge' | 'ironman_embargo';

export interface ChallengeModeSpec {
  id: ChallengeModeId;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  forcedRegion?: RegionId;
  forcedDifficulty?: DifficultyId;
  startingTensionOverride?: number;
  permanentTariffPenalty?: number; // e.g., 0.14 means -14% revenue
  restrictedRareEarths?: boolean; // +12% base defect pressure & higher supply event frequency
}

export const CHALLENGE_MODES: Record<ChallengeModeId, ChallengeModeSpec> = {
  standard_campaign: {
    id: 'standard_campaign',
    name: 'Foundry Campaign',
    badge: 'CLASSIC',
    tagline: 'Choose your region, difficulty vibe, and optional shareable seed.',
    description:
      'Build a leading-edge megafab within 40 quarters. Reach 2nm or 1.4nm High-NA at >=75% yield and >=35% global market share.',
  },
  daily_challenge: {
    id: 'daily_challenge',
    name: 'Daily Fab Challenge',
    badge: 'DAILY',
    tagline: 'One global UTC date seed — compare your Foundry Score locally.',
    description:
      'Every day generates a deterministic regional scenario shared by every player worldwide. Maximize your composite score across yield, share, cash, and speed.',
  },
  ironman_embargo: {
    id: 'ironman_embargo',
    name: 'Ironman Embargo',
    badge: 'IRONMAN',
    tagline: 'Start at Tension 65 with permanent tariff pressure & rare-earth squeeze.',
    description:
      'Sanctions are already tightening on Quarter 1. Navigate permanent 12% tariff drag, scarce neon/rare-earth reserves, and a hair-trigger embargo clock.',
    startingTensionOverride: 65,
    permanentTariffPenalty: 0.12,
    restrictedRareEarths: true,
  },
};

export const CHALLENGE_MODE_LIST: ChallengeModeSpec[] = [
  CHALLENGE_MODES.standard_campaign,
  CHALLENGE_MODES.daily_challenge,
  CHALLENGE_MODES.ironman_embargo,
];

/**
 * Generates a short human-friendly shareable seed code like WFR-2026-A7.
 */
export function formatShareableSeed(raw?: string | number): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim().toUpperCase().slice(0, 24);
  }
  const num = normalizeSeed(raw ?? 2026);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const a = chars[num % chars.length] ?? 'A';
  const b = chars[(num >>> 5) % chars.length] ?? '7';
  const c = chars[(num >>> 10) % chars.length] ?? 'K';
  const d = chars[(num >>> 15) % chars.length] ?? '4';
  return `WFR-${a}${b}${c}${d}`;
}

/**
 * Returns deterministic UTC YYYY-MM-DD key, seed string, and rotating region for Daily Fab Challenge.
 */
export function getDailyChallengeSpec(dateUtc: Date = new Date()): {
  dateKey: string;
  seedCode: string;
  numericSeed: number;
  regionId: RegionId;
  difficulty: DifficultyId;
  targetScore: number;
} {
  const yyyy = dateUtc.getUTCFullYear();
  const mm = String(dateUtc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dateUtc.getUTCDate()).padStart(2, '0');
  const dateKey = `${yyyy}-${mm}-${dd}`;
  const seedCode = `DAILY-${dateKey}`;
  const numericSeed = normalizeSeed(seedCode);
  const regions: RegionId[] = [
    'pacific-island',
    'desert-subsidy',
    'northern-hydro',
    'atlantic-corridor',
  ];
  const regionId = regions[numericSeed % regions.length] ?? 'pacific-island';
  return {
    dateKey,
    seedCode,
    numericSeed,
    regionId,
    difficulty: 'standard',
    targetScore: 1850 + (numericSeed % 450),
  };
}
