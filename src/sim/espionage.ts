import { createInitialStreakState, recordAuditIncident } from './gamification';
import { nextRngStep } from './prng';
import type { GameState } from './types';

export type CovertOpId =
  | 'headhunt_architect'
  | 'blueprint_recon'
  | 'leak_defect_report'
  | 'quiet_sabotage'
  | 'counter_intel_honeytrap';

export interface CovertOpDefinition {
  id: CovertOpId;
  name: string;
  nickname: string;
  requiresTarget: boolean;
  costM: number;
  baseDetectionRisk: number; // 0..1
  suspicionGain: number;
  summary: string;
  blowbackSummary: string;
  fabipediaId: string;
}

export const COVERT_OPS: Record<CovertOpId, CovertOpDefinition> = {
  headhunt_architect: {
    id: 'headhunt_architect',
    name: 'Headhunt Chief Architect',
    nickname: 'Talent Poach',
    requiresTarget: true,
    costM: 22,
    baseDetectionRisk: 0.18,
    suspicionGain: 12,
    summary: 'Recruit a rival’s senior integration lead (+16 R&D, target loses 5% yield).',
    blowbackSummary: 'Caught: +10 Tension, -$18M legal settlement, target attitude -25.',
    fabipediaId: 'corp_espionage',
  },
  blueprint_recon: {
    id: 'blueprint_recon',
    name: 'Litho Blueprint Recon',
    nickname: 'Cleanroom Spy',
    requiresTarget: true,
    costM: 28,
    baseDetectionRisk: 0.28,
    suspicionGain: 18,
    summary: 'Extract process reticle recipes from target (+32 R&D immediately).',
    blowbackSummary: 'Caught: +16 Tension, -$30M fine, target attitude -35.',
    fabipediaId: 'corp_espionage',
  },
  leak_defect_report: {
    id: 'leak_defect_report',
    name: 'Leak Defect Report',
    nickname: 'Stock Short Hit',
    requiresTarget: true,
    costM: 20,
    baseDetectionRisk: 0.24,
    suspicionGain: 14,
    summary: 'Expose rival wafer scrap to markets (slashes target valuation ~22% for cheaper M&A!).',
    blowbackSummary: 'Caught: +14 Tension, -$24M defamation penalty, target attitude -35.',
    fabipediaId: 'corp_antitrust_ma',
  },
  quiet_sabotage: {
    id: 'quiet_sabotage',
    name: 'Quiet Metrology Sabotage',
    nickname: 'Calibration Glitch',
    requiresTarget: true,
    costM: 36,
    baseDetectionRisk: 0.36,
    suspicionGain: 24,
    summary: 'Disrupt rival cleanroom calibration for 3 quarters (heavy yield & cash drain).',
    blowbackSummary: 'Caught: +22 Tension, -$42M sanctions fine, retaliatory embargo pressure!',
    fabipediaId: 'corp_espionage',
  },
  counter_intel_honeytrap: {
    id: 'counter_intel_honeytrap',
    name: 'Counter-Intel Honeytrap',
    nickname: 'Decoy Shield',
    requiresTarget: false,
    costM: 18,
    baseDetectionRisk: 0,
    suspicionGain: -16,
    summary: 'Plant decoy mask files for 4 quarters: cools Suspicion (-16) & blocks rival spies (+10 R&D).',
    blowbackSummary: 'Zero detection risk — purely defensive counter-intelligence.',
    fabipediaId: 'corp_counter_intel',
  },
};

export const COVERT_OP_LIST: CovertOpDefinition[] = [
  COVERT_OPS.headhunt_architect,
  COVERT_OPS.blueprint_recon,
  COVERT_OPS.leak_defect_report,
  COVERT_OPS.quiet_sabotage,
  COVERT_OPS.counter_intel_honeytrap,
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function executeCovertOp(
  state: GameState,
  opId: CovertOpId,
  targetCorpId?: string,
): { state: GameState; ok: boolean; caught: boolean; message: string } {
  if (state.status !== 'playing') {
    return { state, ok: false, caught: false, message: 'Campaign has ended.' };
  }
  if (!Object.prototype.hasOwnProperty.call(COVERT_OPS, opId)) {
    return { state, ok: false, caught: false, message: 'Unknown operation.' };
  }
  const op = COVERT_OPS[opId];
  const usedThisQtr = state.opsThisQuarter ?? 0;
  if (usedThisQtr >= 2) {
    return {
      state,
      ok: false,
      caught: false,
      message: 'Intelligence cell at max capacity (2 covert ops per quarter).',
    };
  }
  if (opId === 'counter_intel_honeytrap' && state.honeytrapQuarters >= 3) {
    return {
      state,
      ok: false,
      caught: false,
      message: 'Counter-Intel Honeytrap is already freshly armed!',
    };
  }
  if (state.cashM < op.costM) {
    return { state, ok: false, caught: false, message: `Need $${op.costM}M covert budget.` };
  }

  const target = op.requiresTarget
    ? state.corps.find((c) => c.id === targetCorpId && !c.acquiredByPlayer)
    : undefined;
  if (op.requiresTarget && !target) {
    return { state, ok: false, caught: false, message: 'Select an independent target corporation.' };
  }

  let rng = state.rngState;
  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(op.fabipediaId);

  // Defensive Honeytrap never triggers blowback
  if (opId === 'counter_intel_honeytrap') {
    const nextSuspicion = clamp(state.suspicion + op.suspicionGain, 0, 100);
    return {
      ok: true,
      caught: false,
      message: 'Counter-Intel Honeytrap active for 4 quarters! Suspicion cooled and decoy logs deployed.',
      state: {
        ...state,
        cashM: Number((state.cashM - op.costM).toFixed(1)),
        rdPoints: Number((state.rdPoints + 10).toFixed(1)),
        suspicion: nextSuspicion,
        honeytrapQuarters: Math.max(state.honeytrapQuarters, 4),
        unlockedFabipedia: Array.from(fabSet),
        visualCues: [
          {
            id: `cue_ci_${state.quarter}_${state.opsExecuted}`,
            x: 4,
            y: 3,
            text: 'Honeytrap Armed!',
            tone: 'info',
            quarter: state.quarter,
          },
        ],
        opsExecuted: state.opsExecuted + 1,
        opsThisQuarter: usedThisQtr + 1,
      },
    };
  }

  // Deterministic detection check scales with current Suspicion/Heat
  const detectionChance = clamp(op.baseDetectionRisk + (state.suspicion / 100) * 0.45, 0.05, 0.92);
  const roll = nextRngStep(rng);
  rng = roll.nextState;
  const caught = roll.value < detectionChance;

  const nextSuspicion = clamp(state.suspicion + op.suspicionGain + (caught ? 12 : 0), 0, 100);

  if (caught && target) {
    const fineM = opId === 'quiet_sabotage' ? 42 : opId === 'blueprint_recon' ? 30 : 20;
    const tensionSpike = opId === 'quiet_sabotage' ? 22 : opId === 'blueprint_recon' ? 16 : 12;
    const nextCorps = state.corps.map((c) =>
      c.id === target.id
        ? { ...c, attitude: clamp(c.attitude - 35, -100, 100), posture: 'Hostile Bidder' as const }
        : c,
    );
    return {
      ok: true,
      caught: true,
      message: `Espionage Detected by ${target.name}! Fined -$${fineM}M and Tension spiked +${tensionSpike}.`,
      state: {
        ...state,
        rngState: rng,
        cashM: Number((state.cashM - op.costM - fineM).toFixed(1)),
        tension: Number(clamp(state.tension + tensionSpike, 0, 100).toFixed(1)),
        suspicion: nextSuspicion,
        corps: nextCorps,
        unlockedFabipedia: Array.from(fabSet),
        opsExecuted: state.opsExecuted + 1,
        opsThisQuarter: usedThisQtr + 1,
        streaks: recordAuditIncident(state.streaks ?? createInitialStreakState()),
        visualCues: [
          {
            id: `cue_esp_caught_${state.quarter}_${state.opsExecuted}`,
            x: 2,
            y: 2,
            text: 'Espionage Detected!',
            tone: 'danger',
            quarter: state.quarter,
          },
        ],
      },
    };
  }

  // Operation succeeded cleanly!
  let rdGain = 0;
  let msg = '';
  const nextCorps = state.corps.map((c) => {
    if (!target || c.id !== target.id) return c;
    if (opId === 'headhunt_architect') {
      rdGain = 16;
      msg = `Headhunted senior architect from ${c.name} (+16 R&D)!`;
      return { ...c, yieldPct: Math.max(45, c.yieldPct - 5), attitude: clamp(c.attitude - 10, -100, 100) };
    }
    if (opId === 'blueprint_recon') {
      rdGain = 32;
      msg = `Blueprint Recon succeeded at ${c.name} (+32 R&D)!`;
      return { ...c, attitude: clamp(c.attitude - 8, -100, 100) };
    }
    if (opId === 'leak_defect_report') {
      msg = `Leaked defect report hammered ${c.name}'s share price (-22% valuation)!`;
      return {
        ...c,
        prHitQuarters: 3,
        distressed: true,
        marketCapM: Math.max(95, Math.round(c.marketCapM * 0.78)),
        sharePrice: Number(Math.max(12, c.sharePrice * 0.78).toFixed(1)),
        attitude: clamp(c.attitude - 14, -100, 100),
      };
    }
    // quiet_sabotage
    msg = `Quiet sabotage disrupted ${c.name}'s cleanroom calibration for 3 quarters!`;
    return {
      ...c,
      sabotageQuarters: 3,
      yieldPct: Math.max(42, c.yieldPct - 9),
      distressed: true,
      attitude: clamp(c.attitude - 16, -100, 100),
    };
  });

  return {
    ok: true,
    caught: false,
    message: msg,
    state: {
      ...state,
      rngState: rng,
      cashM: Number((state.cashM - op.costM).toFixed(1)),
      rdPoints: Number((state.rdPoints + rdGain).toFixed(1)),
      suspicion: nextSuspicion,
      corps: nextCorps,
      unlockedFabipedia: Array.from(fabSet),
      opsExecuted: state.opsExecuted + 1,
      opsThisQuarter: usedThisQtr + 1,
      visualCues: [
        {
          id: `cue_esp_ok_${state.quarter}_${state.opsExecuted}`,
          x: 4,
          y: 2,
          text: rdGain > 0 ? `+${rdGain} R&D Recon!` : 'Covert Op Success!',
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
    },
  };
}
