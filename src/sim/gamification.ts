import type { MegaCorpState } from './corps';
import type { PressReviewCard, ProductSku } from './skus';

export const CLEAN_BATCH_TARGET_YIELD = 78;
export const DIPLOMACY_TENSION_CAP = 42;
export const CLEAN_AUDIT_MAX_HEAT = 55;

export interface StreakState {
  cleanBatch: number;
  bestCleanBatch: number;
  onTimeTapeOut: number;
  bestOnTimeTapeOut: number;
  cleanAudit: number;
  bestCleanAudit: number;
  diplomacyMomentum: number;
  bestDiplomacyMomentum: number;
}

export type DiegeticRewardCueKind =
  | 'clean_batch'
  | 'contract_complete'
  | 'node_breakthrough';

export interface DiegeticRewardCue {
  kind: DiegeticRewardCueKind;
  quarter: number;
  seq: number;
  label: string;
}

export interface QuarterTallySnapshot {
  quarter: number;
  revenueM: number;
  netCashM: number;
  yieldPct: number;
  yieldBonusPct: number;
  yieldBonusCashM: number;
  pressScoreDelta: number;
  latestPressScore: number | null;
  streakMultiplier: number;
  rivalRank: number;
  rivalRankDelta: number;
  totalRankedFirms: number;
  cleanBatchStreak: number;
  harmonicPitchStep: number;
}

export function createInitialStreakState(): StreakState {
  return {
    cleanBatch: 0,
    bestCleanBatch: 0,
    onTimeTapeOut: 0,
    bestOnTimeTapeOut: 0,
    cleanAudit: 0,
    bestCleanAudit: 0,
    diplomacyMomentum: 0,
    bestDiplomacyMomentum: 0,
  };
}

/**
 * Escalating Clean Batch yield bonus cap (0% -> +2.4% max cap at 6+ consecutive clean quarters).
 */
export function getCleanBatchYieldBonusPct(cleanBatchStreak: number): number {
  const s = Number.isFinite(cleanBatchStreak) ? Math.max(0, Math.floor(cleanBatchStreak)) : 0;
  if (s <= 0) return 0;
  return Number(Math.min(2.4, s * 0.4).toFixed(2));
}

/**
 * Gentle physical defect-density trim earned from sustained cleanroom discipline.
 */
export function getCleanBatchDefectMultiplier(cleanBatchStreak: number): number {
  const s = Number.isFinite(cleanBatchStreak) ? Math.max(0, Math.floor(cleanBatchStreak)) : 0;
  if (s <= 0) return 1;
  return Number((1 - Math.min(0.015, s * 0.0025)).toFixed(4));
}

/**
 * Quarter-end efficiency cash bonus ($M) scaled by Clean Batch yield bonus cap.
 */
export function getCleanBatchBonusCashM(cleanBatchStreak: number, revenueM: number): number {
  const bonusPct = getCleanBatchYieldBonusPct(cleanBatchStreak);
  if (bonusPct <= 0 || !Number.isFinite(revenueM) || revenueM <= 0) return 0;
  return Number(Math.min(4.5, (revenueM * bonusPct) / 100).toFixed(1));
}

/**
 * Harmonic Web Audio pitch step (0..7) so consecutive Clean Batch quarters climb musically.
 */
export function getStreakHarmonicStep(cleanBatchStreak: number): number {
  const s = Number.isFinite(cleanBatchStreak) ? Math.max(0, Math.floor(cleanBatchStreak)) : 0;
  return Math.min(7, Math.max(0, s - 1));
}

/**
 * Composite streak score & XP multiplier (1.00x .. 1.50x).
 */
export function computeStreakMultiplier(streaks: StreakState): number {
  const cb = Math.max(0, streaks.cleanBatch || 0);
  const to = Math.max(0, streaks.onTimeTapeOut || 0);
  const ca = Math.max(0, streaks.cleanAudit || 0);
  const dm = Math.max(0, streaks.diplomacyMomentum || 0);

  const bonus =
    Math.min(0.18, cb * 0.03) +
    Math.min(0.14, to * 0.035) +
    Math.min(0.08, ca * 0.01) +
    Math.min(0.1, dm * 0.025);
  return Number((1 + Math.min(0.5, bonus)).toFixed(2));
}

/**
 * Pure per-quarter update for Clean Batch, Clean-Audit, and Diplomacy Momentum streaks.
 */
export function stepStreaksQuarter(
  prev: StreakState,
  params: {
    yieldPct: number;
    shippedUnits: number;
    tension: number;
    prevMarketShare: number;
    nextMarketShare: number;
    auditHeat: number;
    whistleblowerTriggered: boolean;
    majorDefectScandal: boolean;
  },
): StreakState {
  const hitCleanBatch =
    params.shippedUnits > 0 && params.yieldPct >= CLEAN_BATCH_TARGET_YIELD;
  const cleanBatch = hitCleanBatch ? prev.cleanBatch + 1 : 0;

  const hitCleanAudit =
    !params.whistleblowerTriggered &&
    !params.majorDefectScandal &&
    params.auditHeat < CLEAN_AUDIT_MAX_HEAT;
  const cleanAudit = hitCleanAudit ? prev.cleanAudit + 1 : 0;

  const shareExpanded = params.nextMarketShare >= params.prevMarketShare + 0.05;
  const hitDiplomacy = params.tension <= DIPLOMACY_TENSION_CAP && shareExpanded;
  const diplomacyMomentum = hitDiplomacy ? prev.diplomacyMomentum + 1 : 0;

  return {
    cleanBatch,
    bestCleanBatch: Math.max(prev.bestCleanBatch, cleanBatch),
    onTimeTapeOut: prev.onTimeTapeOut,
    bestOnTimeTapeOut: Math.max(prev.bestOnTimeTapeOut, prev.onTimeTapeOut),
    cleanAudit,
    bestCleanAudit: Math.max(prev.bestCleanAudit, cleanAudit),
    diplomacyMomentum,
    bestDiplomacyMomentum: Math.max(prev.bestDiplomacyMomentum, diplomacyMomentum),
  };
}

/**
 * Updates On-Time Tape-Out Streak when launching a new custom SKU.
 * Hits schedule/TDP envelope when thermal throttling <= 10% and review >= 6.8/10.
 */
export function recordSkuTapeOutStreak(
  prev: StreakState,
  pressReview: Pick<PressReviewCard, 'thermalThrottlePct' | 'overallScore'>,
): StreakState {
  const withinEnvelope =
    pressReview.thermalThrottlePct <= 10 && pressReview.overallScore >= 6.8;
  const next = withinEnvelope ? prev.onTimeTapeOut + 1 : 0;
  return {
    ...prev,
    onTimeTapeOut: next,
    bestOnTimeTapeOut: Math.max(prev.bestOnTimeTapeOut, next),
  };
}

/**
 * Resets Zero-Incident / Clean-Audit Streak immediately on covert detection or backroom exposure.
 */
export function recordAuditIncident(prev: StreakState): StreakState {
  return {
    ...prev,
    cleanAudit: 0,
  };
}

export function computePlayerValuationRank(
  playerValuationM: number,
  corps: readonly MegaCorpState[],
): { rank: number; total: number } {
  const activeRivals = corps.filter((c) => !c.acquiredByPlayer);
  let ahead = 0;
  for (const r of activeRivals) {
    if (r.marketCapM > playerValuationM) ahead++;
  }
  return {
    rank: ahead + 1,
    total: activeRivals.length + 1,
  };
}

export function computePortfolioPressStats(skus: readonly ProductSku[]): {
  latestScore: number | null;
  deltaFromBaseline: number;
} {
  const reviewed = skus.filter((s) => s.active && s.pressReview);
  if (reviewed.length === 0) {
    return { latestScore: null, deltaFromBaseline: 0 };
  }
  const latest = reviewed[0]!.pressReview!.overallScore;
  if (reviewed.length === 1) {
    return {
      latestScore: latest,
      deltaFromBaseline: Number((latest - 7.0).toFixed(1)),
    };
  }
  const olderAvg =
    reviewed
      .slice(1)
      .reduce((sum, s) => sum + (s.pressReview?.overallScore ?? 7.0), 0) /
    (reviewed.length - 1);
  return {
    latestScore: latest,
    deltaFromBaseline: Number((latest - olderAvg).toFixed(1)),
  };
}
