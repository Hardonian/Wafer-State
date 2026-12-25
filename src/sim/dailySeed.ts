import { getDailyChallengeSpec } from './challenges';
import {
  MUTATOR_BY_CODE,
  type MutatorId,
  RUN_MUTATORS,
} from './mutators';
import { nextRngStep, normalizeSeed } from './prng';
import type { DifficultyId, NodeTier, RegionId } from './types';

export const MAX_DAILY_HISTORY_DAYS = 30;

const REGION_TO_SHORT: Record<RegionId, string> = {
  'pacific-island': 'PAC',
  'desert-subsidy': 'DES',
  'northern-hydro': 'HYD',
  'atlantic-corridor': 'ATL',
  'alpine-quantum': 'ALP',
  'lunar-ridge': 'LUN',
};

const SHORT_TO_REGION: Record<string, RegionId> = Object.fromEntries(
  Object.entries(REGION_TO_SHORT).map(([k, v]) => [v, k as RegionId]),
);

const DIFF_TO_SHORT: Record<DifficultyId, string> = {
  cozy: 'CZ',
  standard: 'ST',
  mogul: 'MG',
};

const SHORT_TO_DIFF: Record<string, DifficultyId> = {
  CZ: 'cozy',
  ST: 'standard',
  MG: 'mogul',
};

const DAILY_ELIGIBLE_MUTATORS: MutatorId[] = [
  'hyper_subsidy_era',
  'solar_storm_decade',
  'lean_bootstrapper',
  'silicon_cold_war',
  'double_speed_rd',
];

export type DailyMedalTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface DailySeedChallengeSpec {
  dateKey: string;
  seedCode: string;
  numericSeed: number;
  regionId: RegionId;
  difficulty: DifficultyId;
  mutators: MutatorId[];
  thresholds: {
    bronze: number;
    silver: number;
    gold: number;
  };
  challengeCode: string;
}

export interface DailyChallengeHistoryEntry {
  dateKey: string;
  seedCode: string;
  challengeCode: string;
  regionId: RegionId;
  mutators: MutatorId[];
  score: number;
  medal: DailyMedalTier;
  activeNode: NodeTier;
  yieldPct: number;
  quarters: number;
  savedAtIso: string;
}

function shortChecksumHex(payload: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Encodes a deterministic, human-shareable Challenge Code (zero network needed).
 * Format: WFC1-<REGION>-<DIFF>-<MUTATORS>-<SEEDTOKEN>-<CHK4>
 */
export function encodeChallengeCode(opts: {
  seedCode: string;
  regionId: RegionId;
  difficulty?: DifficultyId;
  mutators?: readonly MutatorId[];
}): string {
  const reg = REGION_TO_SHORT[opts.regionId] ?? 'PAC';
  const diff = DIFF_TO_SHORT[opts.difficulty ?? 'standard'] ?? 'ST';
  const mutCodes = (opts.mutators ?? [])
    .map((id) => RUN_MUTATORS[id]?.code)
    .filter((c): c is string => Boolean(c));
  const mutPart = mutCodes.length > 0 ? Array.from(new Set(mutCodes)).sort().join('+') : 'NONE';
  const cleanSeed = opts.seedCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-/g, '_')
    .slice(0, 20) || 'WFR_2026';
  const core = `WFC1-${reg}-${diff}-${mutPart}-${cleanSeed}`;
  return `${core}-${shortChecksumHex(core)}`;
}

export function decodeChallengeCode(
  raw: string,
):
  | {
      ok: true;
      seedCode: string;
      regionId: RegionId;
      difficulty: DifficultyId;
      mutators: MutatorId[];
      dateKey?: string;
    }
  | { ok: false; error: string } {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) {
    return { ok: false, error: 'Paste a WFC1-... challenge code first.' };
  }
  const parts = trimmed.split('-');
  if (parts.length !== 6 || parts[0] !== 'WFC1') {
    return {
      ok: false,
      error: 'Invalid format (expected WFC1-REG-DIFF-MUTS-SEED-CHK).',
    };
  }
  const [, regCode, diffCode, mutPart, seedToken, chk] = parts;
  const core = `WFC1-${regCode}-${diffCode}-${mutPart}-${seedToken}`;
  if (shortChecksumHex(core) !== chk) {
    return {
      ok: false,
      error: 'Challenge code checksum mismatch — check for typos.',
    };
  }

  const regionId = regCode ? SHORT_TO_REGION[regCode] : undefined;
  if (!regionId) return { ok: false, error: `Unknown region code "${regCode}".` };

  const difficulty = diffCode ? SHORT_TO_DIFF[diffCode] : undefined;
  if (!difficulty) return { ok: false, error: `Unknown difficulty code "${diffCode}".` };

  const mutators: MutatorId[] = [];
  if (mutPart && mutPart !== 'NONE') {
    for (const token of mutPart.split('+')) {
      const mId = MUTATOR_BY_CODE[token];
      if (!mId) {
        return { ok: false, error: `Unknown mutator code "${token}".` };
      }
      if (!mutators.includes(mId)) mutators.push(mId);
    }
  }

  const seedCode = (seedToken ?? 'WFR_2026').replace(/_/g, '-');
  const dailyMatch = seedCode.match(/^DAILY-(\d{4}-\d{2}-\d{2})$/);

  return {
    ok: true,
    seedCode,
    regionId,
    difficulty,
    mutators,
    dateKey: dailyMatch?.[1],
  };
}

/**
 * Deterministic UTC-date Daily Seed Challenge generator with rotating region,
 * 1-2 daily mutators, Bronze/Silver/Gold thresholds, and shareable WFC1 code.
 */
export function getDailySeedChallenge(dateUtc: Date = new Date()): DailySeedChallengeSpec {
  const base = getDailyChallengeSpec(dateUtc);
  let rng = normalizeSeed(`DAILY-MUT-${base.dateKey}`);

  const s1 = nextRngStep(rng);
  rng = s1.nextState;
  const firstIdx = Math.floor(s1.value * DAILY_ELIGIBLE_MUTATORS.length);
  const firstMut = DAILY_ELIGIBLE_MUTATORS[firstIdx] ?? 'hyper_subsidy_era';

  const s2 = nextRngStep(rng);
  rng = s2.nextState;
  const mutators: MutatorId[] = [firstMut];
  if (s2.value >= 0.45) {
    const s3 = nextRngStep(rng);
    const secondIdx = Math.floor(s3.value * DAILY_ELIGIBLE_MUTATORS.length);
    const secondMut = DAILY_ELIGIBLE_MUTATORS[secondIdx];
    if (secondMut && secondMut !== firstMut) {
      mutators.push(secondMut);
    }
  }

  const silver = base.targetScore;
  const bronze = Math.round(silver * 0.78);
  const gold = Math.round(silver * 1.22);

  const challengeCode = encodeChallengeCode({
    seedCode: base.seedCode,
    regionId: base.regionId,
    difficulty: base.difficulty,
    mutators,
  });

  return {
    dateKey: base.dateKey,
    seedCode: base.seedCode,
    numericSeed: base.numericSeed,
    regionId: base.regionId,
    difficulty: base.difficulty,
    mutators,
    thresholds: { bronze, silver, gold },
    challengeCode,
  };
}

export function evaluateDailyMedal(
  score: number,
  thresholds: { bronze: number; silver: number; gold: number },
): DailyMedalTier {
  if (!Number.isFinite(score)) return 'none';
  if (score >= thresholds.gold) return 'gold';
  if (score >= thresholds.silver) return 'silver';
  if (score >= thresholds.bronze) return 'bronze';
  return 'none';
}

/**
 * Upserts a Daily Seed Personal Best while preserving up to 30 days of local history.
 */
export function recordDailyChallengeBest(
  existing: readonly DailyChallengeHistoryEntry[],
  candidate: DailyChallengeHistoryEntry,
): DailyChallengeHistoryEntry[] {
  const next = [...existing];
  const idx = next.findIndex((e) => e.dateKey === candidate.dateKey);
  if (idx >= 0) {
    const prev = next[idx]!;
    if (candidate.score >= prev.score) {
      next[idx] = candidate;
    }
  } else {
    next.unshift(candidate);
  }
  next.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  return next.slice(0, MAX_DAILY_HISTORY_DAYS);
}
