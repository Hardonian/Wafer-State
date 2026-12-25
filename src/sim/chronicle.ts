import { computeCampaignScore } from './achievements';
import { computeStreakMultiplier } from './gamification';
import type { MacroPhaseId } from './macro';
import { RUN_MUTATORS } from './mutators';
import { type MedalTier, evaluateScenarioProgress } from './scenarios';
import type { GameState, NodeTier } from './types';
import { NODE_ORDER } from './yieldPhysics';

export interface ChronicleSnapshot {
  quarter: number;
  cashM: number;
  yieldPct: number;
  marketShare: number;
  tension: number;
  auditHeat: number;
  valuationM: number;
  activeNode: NodeTier;
  skuRevenueM: number;
  macroPhase: MacroPhaseId;
  keyNote?: string;
}

export interface InflectionMarker {
  quarter: number;
  label: string;
  tone: 'positive' | 'warning' | 'danger';
}

export interface FlowPacingDriver {
  category: 'streak' | 'contract' | 'mutator' | 'rivalry';
  label: string;
  impactText: string;
}

export interface ChroniclePacingReadout {
  masterySeries: number[]; // 0..100 composite mastery index per snapshot
  tensionSeries: number[]; // 0..100 geopolitical tension per snapshot
  peakStreakMultiplier: number;
  contractsCompleted: number;
  bestCleanBatchStreak: number;
  bestTapeOutStreak: number;
  bestCleanAuditStreak: number;
  bestDiplomacyStreak: number;
  drivers: FlowPacingDriver[];
}

export interface ChronicleReport {
  outcomeTitle: string;
  causeSummary: string;
  foundryScore: number;
  medal: MedalTier;
  playerValuationM: number;
  fabipediaCount: number;
  seedCode: string;
  quartersPlayed: number;
  inflections: InflectionMarker[];
  rivalStandings: { name: string; valuationM: number; isPlayer: boolean; owned: boolean }[];
  snapshots: ChronicleSnapshot[];
  pacing: ChroniclePacingReadout;
}

export function computePlayerValuationM(state: GameState): number {
  const revRunRate = Math.max(0, state.resources.revenueM) * 4;
  const shareValue = state.marketShare * 9.5;
  const yieldBonus = state.yieldBreakdown.yieldPct * 2.4;
  const cashFloor = Math.max(0, state.cashM) * 0.85;
  const ownedBonus = state.corps.filter((c) => c.acquiredByPlayer).length * 140;
  return Math.max(80, Math.round(revRunRate * 1.45 + shareValue + yieldBonus + cashFloor + ownedBonus));
}

export function captureChronicleSnapshot(
  state: GameState,
  keyNote?: string,
): ChronicleSnapshot {
  const skuRevenueM = Number(
    state.skus
      .filter((s) => s.active)
      .reduce((sum, s) => sum + s.quarterlyRevenueM, 0)
      .toFixed(1),
  );
  return {
    quarter: state.quarter,
    cashM: state.cashM,
    yieldPct: state.yieldBreakdown.yieldPct,
    marketShare: state.marketShare,
    tension: state.tension,
    auditHeat: state.auditHeat,
    valuationM: computePlayerValuationM(state),
    activeNode: state.activeNode,
    skuRevenueM,
    macroPhase: state.macro.phase,
    keyNote,
  };
}

export function buildChronicleReport(state: GameState): ChronicleReport {
  const scenEval = evaluateScenarioProgress(state);
  const playerVal = computePlayerValuationM(state);
  const snapshots = state.chronicle;

  const inflections: InflectionMarker[] = [];
  let prevNode: NodeTier | null = null;
  let lowestYield: { q: number; y: number } | null = null;
  let peakCashJump: { q: number; delta: number } | null = null;

  for (let i = 0; i < snapshots.length; i++) {
    const snap = snapshots[i]!;
    if (prevNode && snap.activeNode !== prevNode) {
      inflections.push({
        quarter: snap.quarter,
        label: `Node Shrink → ${snap.activeNode}`,
        tone: 'positive',
      });
    }
    prevNode = snap.activeNode;

    if (!lowestYield || snap.yieldPct < lowestYield.y) {
      lowestYield = { q: snap.quarter, y: snap.yieldPct };
    }
    if (i > 0) {
      const delta = snap.cashM - snapshots[i - 1]!.cashM;
      if (!peakCashJump || delta > peakCashJump.delta) {
        peakCashJump = { q: snap.quarter, delta };
      }
    }
    if (snap.keyNote && inflections.length < 7) {
      inflections.push({
        quarter: snap.quarter,
        label: snap.keyNote,
        tone: snap.keyNote.toLowerCase().includes('scandal') || snap.keyNote.toLowerCase().includes('embargo')
          ? 'danger'
          : 'warning',
      });
    }
  }

  if (lowestYield && lowestYield.y < 68) {
    inflections.push({
      quarter: lowestYield.q,
      label: `Lowest Yield Trough (${lowestYield.y.toFixed(1)}%)`,
      tone: 'danger',
    });
  }
  if (peakCashJump && peakCashJump.delta > 30) {
    inflections.push({
      quarter: peakCashJump.q,
      label: `Best Quarter Cash Surge (+$${Math.round(peakCashJump.delta)}M)`,
      tone: 'positive',
    });
  }

  inflections.sort((a, b) => a.quarter - b.quarter);

  const rivalStandings = [
    { name: 'Your Megafab', valuationM: playerVal, isPlayer: true, owned: false },
    ...state.corps.slice(0, 6).map((c) => ({
      name: c.name,
      valuationM: c.marketCapM,
      isPlayer: false,
      owned: c.acquiredByPlayer,
    })),
  ].sort((a, b) => b.valuationM - a.valuationM);

  const outcomeTitle =
    state.status === 'won_space'
      ? 'Space Hegemony Victory'
      : state.status === 'won_takeover'
        ? 'Corporate Monopoly Victory'
        : state.status === 'won'
          ? scenEval.scenario
            ? `${scenEval.scenario.title} Cleared!`
            : 'Silicon Hegemony Victory'
          : state.status === 'lost_embargo'
            ? 'Geopolitical Embargo Defeat'
            : state.status === 'lost_bankrupt'
              ? 'Campus Insolvency Defeat'
              : state.status === 'lost_timeout'
                ? 'Campaign Term Expired'
                : `Live Executive Chronicle (Q${state.quarter})`;

  const causeSummary =
    state.status === 'lost_embargo'
      ? 'Tension reached 100, triggering total export license revocation.'
      : state.status === 'lost_bankrupt'
        ? 'Cash fell below insolvency credit floor during cleanroom expansion.'
        : state.status === 'won_space'
          ? 'Orbital AI Datacenter constellation deployed above 72% yield.'
          : state.status === 'won_takeover'
            ? 'Unified 3+ global semiconductor mega-corps via strategic M&A.'
            : state.status === 'won'
              ? `Scaled cleanly to ${state.activeNode} at ${state.yieldBreakdown.yieldPct.toFixed(1)}% yield and ${state.marketShare.toFixed(1)}% global share.`
              : `Currently operating on ${state.activeNode} in ${state.macro.phase.replace('_', ' ')} macro cycle.`;

  const streaks = state.streaks;
  const bestCleanBatchStreak = streaks?.bestCleanBatch ?? 0;
  const bestTapeOutStreak = streaks?.bestOnTimeTapeOut ?? 0;
  const bestCleanAuditStreak = streaks?.bestCleanAudit ?? 0;
  const bestDiplomacyStreak = streaks?.bestDiplomacyMomentum ?? 0;
  const contractsCompleted = state.contractsCompleted ?? 0;
  const peakStreakMultiplier = streaks ? computeStreakMultiplier(streaks) : 1;

  const masterySeries = snapshots.map((s) => {
    const nodeFactor = (NODE_ORDER.indexOf(s.activeNode) / Math.max(1, NODE_ORDER.length - 1)) * 35;
    const yieldFactor = Math.min(45, s.yieldPct * 0.45);
    const shareFactor = Math.min(20, s.marketShare * 0.45);
    return Math.round(Math.max(5, Math.min(100, nodeFactor + yieldFactor + shareFactor)));
  });
  const tensionSeries = snapshots.map((s) => Math.round(s.tension));

  const drivers: FlowPacingDriver[] = [];
  if (bestCleanBatchStreak > 0) {
    drivers.push({
      category: 'streak',
      label: `Clean Batch Streak (${bestCleanBatchStreak} Qtrs)`,
      impactText: `+${bestCleanBatchStreak * 14} Score & sustained yield discipline`,
    });
  }
  if (bestTapeOutStreak > 0) {
    drivers.push({
      category: 'streak',
      label: `Cool Tape-Out Streak (${bestTapeOutStreak} SKUs)`,
      impactText: `+${bestTapeOutStreak * 18} Score & unthrottled press acclaim`,
    });
  }
  if (bestDiplomacyStreak > 0 || bestCleanAuditStreak >= 3) {
    drivers.push({
      category: 'streak',
      label: `Clean Audit (${bestCleanAuditStreak}Q) · Diplomacy (${bestDiplomacyStreak}Q)`,
      impactText: `${peakStreakMultiplier.toFixed(2)}x Peak Flow Multiplier`,
    });
  }
  if (contractsCompleted > 0) {
    drivers.push({
      category: 'contract',
      label: `${contractsCompleted} Dynamic Side Contract${contractsCompleted === 1 ? '' : 's'} Closed`,
      impactText: `+${contractsCompleted * 35} Score & era bonus grants`,
    });
  }
  if (state.nemesis) {
    drivers.push({
      category: 'rivalry',
      label: `Nemesis Duel vs. ${state.nemesis.ceoName}`,
      impactText: `${state.nemesis.playerPillarsWon}–${state.nemesis.nemesisPillarsWon} across Share, Node & Crown`,
    });
  }
  for (const mId of state.activeMutators ?? []) {
    const spec = RUN_MUTATORS[mId];
    if (spec) {
      drivers.push({
        category: 'mutator',
        label: `Mutator: ${spec.name}`,
        impactText: spec.leaderboardExcluded ? 'Showcase Run' : `${spec.scoreMultiplier}x Score Mult`,
      });
    }
  }

  return {
    outcomeTitle,
    causeSummary,
    foundryScore: computeCampaignScore(state),
    medal: scenEval.medal,
    playerValuationM: playerVal,
    fabipediaCount: state.unlockedFabipedia.length,
    seedCode: state.seedCode,
    quartersPlayed: state.quarter,
    inflections: inflections.slice(0, 8),
    rivalStandings,
    snapshots,
    pacing: {
      masterySeries,
      tensionSeries,
      peakStreakMultiplier,
      contractsCompleted,
      bestCleanBatchStreak,
      bestTapeOutStreak,
      bestCleanAuditStreak,
      bestDiplomacyStreak,
      drivers,
    },
  };
}

export function exportChronicleReplayJson(state: GameState): string {
  return JSON.stringify(
    {
      format: 'wafer-state-chronicle-v1',
      exportedAtIso: new Date().toISOString(),
      seedCode: state.seedCode,
      regionId: state.regionId,
      difficulty: state.difficulty,
      scenarioId: state.scenarioId ?? null,
      report: buildChronicleReport(state),
    },
    null,
    2,
  );
}
