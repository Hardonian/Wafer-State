import { nextRngStep, normalizeSeed } from './prng';
import type { ProductSku } from './skus';
import type { GameState } from './types';

export type SideContractKind =
  | 'hold_yield'
  | 'elite_yield'
  | 'cool_gpu_launch'
  | 'acclaimed_tapeout'
  | 'dual_source_hbm'
  | 'stockpile_buffer'
  | 'calm_expansion'
  | 'cleanroom_standard';

export type SideContractStatus =
  | 'offered'
  | 'active'
  | 'completed'
  | 'declined'
  | 'expired';

export interface SideContractReward {
  cashM?: number;
  rdPoints?: number;
  tensionDelta?: number;
  marketShareDelta?: number;
  pressHypeBonus?: number;
  sootheSupplyRisk?: boolean;
}

export interface SideContract {
  id: string;
  era: number;
  kind: SideContractKind;
  title: string;
  objectiveText: string;
  rewardText: string;
  status: SideContractStatus;
  progress: number;
  target: number;
  unit: string;
  thresholdValue: number;
  createdQuarter: number;
  expiresQuarter: number;
  reward: SideContractReward;
}

export const CONTRACT_ERA_SPAN_QUARTERS = 4;

export function getContractEra(quarter: number): number {
  return Math.max(1, Math.floor((Math.max(1, quarter) - 1) / CONTRACT_ERA_SPAN_QUARTERS) + 1);
}

interface ContractTemplate {
  kind: SideContractKind;
  minEra: number;
  build: (state: GameState, era: number, grantMult: number) => Omit<SideContract, 'id' | 'status'>;
  isEligible: (state: GameState) => boolean;
}

const CONTRACT_TEMPLATES: ContractTemplate[] = [
  {
    kind: 'hold_yield',
    minEra: 1,
    isEligible: (s) => s.yieldBreakdown.yieldPct < 88,
    build: (s, era, grantMult) => {
      const cashM = Math.round(25 * grantMult);
      return {
        era,
        kind: 'hold_yield',
        title: 'Cleanroom Yield Charter',
        objectiveText: 'Hold >=78% Yield for 2 Qtrs',
        rewardText: `+$${cashM}M Efficiency Grant`,
        progress: 0,
        target: 2,
        unit: 'Qtrs',
        thresholdValue: 78,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 7,
        reward: { cashM },
      };
    },
  },
  {
    kind: 'cool_gpu_launch',
    minEra: 1,
    isEligible: (s) => s.skus.filter((k) => k.active).length < 6,
    build: (s, era, grantMult) => {
      const cashM = Math.round(20 * grantMult);
      return {
        era,
        kind: 'cool_gpu_launch',
        title: 'Eco-Cool Accelerator Bid',
        objectiveText: 'Launch a <280W GPU or ASIC',
        rewardText: `+15 Press Hype & +$${cashM}M`,
        progress: 0,
        target: 1,
        unit: 'SKU',
        thresholdValue: 280,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 8,
        reward: { cashM, pressHypeBonus: 15 },
      };
    },
  },
  {
    kind: 'dual_source_hbm',
    minEra: 1,
    isEligible: (s) =>
      s.supplyChain.some(
        (m) =>
          (m.id === 'hbm_stacks' || m.id === 'noble_gases') &&
          !m.dualSourced &&
          !m.verticalIntegrated,
      ),
    build: (s, era, grantMult) => {
      const cashM = Math.round(22 * grantMult);
      return {
        era,
        kind: 'dual_source_hbm',
        title: 'Resilient Memory Corridor',
        objectiveText: 'Dual-Source HBM or Specialty Gas',
        rewardText: `-8 Tension & +$${cashM}M`,
        progress: 0,
        target: 1,
        unit: 'Channel',
        thresholdValue: 1,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 8,
        reward: { cashM, tensionDelta: -8, sootheSupplyRisk: true },
      };
    },
  },
  {
    kind: 'cleanroom_standard',
    minEra: 1,
    isEligible: (s) => s.resources.cleanroomScore < 68,
    build: (s, era, grantMult) => {
      const targetScore = Math.min(82, Math.max(52, Math.round(s.resources.cleanroomScore + 12)));
      const cashM = Math.round(18 * grantMult);
      return {
        era,
        kind: 'cleanroom_standard',
        title: 'ISO-1 Air Certification',
        objectiveText: `Reach Cleanroom Score >=${targetScore}`,
        rewardText: `+12 R&D & +$${cashM}M`,
        progress: Math.round(s.resources.cleanroomScore),
        target: targetScore,
        unit: 'ISO',
        thresholdValue: targetScore,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 7,
        reward: { cashM, rdPoints: 12 },
      };
    },
  },
  {
    kind: 'calm_expansion',
    minEra: 1,
    isEligible: (s) => s.tension <= 55,
    build: (s, era, grantMult) => {
      const cashM = Math.round(24 * grantMult);
      return {
        era,
        kind: 'calm_expansion',
        title: 'Open-Lanes Trade Compact',
        objectiveText: 'Keep Tension <=40 for 3 Qtrs',
        rewardText: `-6 Tension & +$${cashM}M`,
        progress: 0,
        target: 3,
        unit: 'Qtrs',
        thresholdValue: 40,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 8,
        reward: { cashM, tensionDelta: -6 },
      };
    },
  },
  {
    kind: 'stockpile_buffer',
    minEra: 2,
    isEligible: (s) =>
      s.supplyChain.reduce((acc, m) => acc + m.stockpileQuarters, 0) < 10,
    build: (s, era, grantMult) => {
      const cur = s.supplyChain.reduce((acc, m) => acc + m.stockpileQuarters, 0);
      const targetBuf = Math.max(6, Math.round(cur + 4));
      const cashM = Math.round(26 * grantMult);
      return {
        era,
        kind: 'stockpile_buffer',
        title: 'Strategic Buffer Reserve',
        objectiveText: `Hold >=${targetBuf} Qtrs Total Material Stockpile`,
        rewardText: `+$${cashM}M & -4 Tension`,
        progress: Math.floor(cur),
        target: targetBuf,
        unit: 'Qtrs',
        thresholdValue: targetBuf,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 7,
        reward: { cashM, tensionDelta: -4, sootheSupplyRisk: true },
      };
    },
  },
  {
    kind: 'acclaimed_tapeout',
    minEra: 2,
    isEligible: () => true,
    build: (s, era, grantMult) => {
      const cashM = Math.round(28 * grantMult);
      return {
        era,
        kind: 'acclaimed_tapeout',
        title: 'Editor’s Choice Tape-Out',
        objectiveText: 'Launch a >=8.0/10 Press-Reviewed SKU',
        rewardText: `+$${cashM}M & +1.4% Share`,
        progress: 0,
        target: 1,
        unit: 'SKU',
        thresholdValue: 8.0,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 8,
        reward: { cashM, marketShareDelta: 1.4 },
      };
    },
  },
  {
    kind: 'elite_yield',
    minEra: 3,
    isEligible: () => true,
    build: (s, era, grantMult) => {
      const cashM = Math.round(34 * grantMult);
      return {
        era,
        kind: 'elite_yield',
        title: 'Six-Sigma Sovereign Lot',
        objectiveText: 'Hold >=84% Yield for 2 Qtrs',
        rewardText: `+$${cashM}M & +10 R&D`,
        progress: 0,
        target: 2,
        unit: 'Qtrs',
        thresholdValue: 84,
        createdQuarter: s.quarter,
        expiresQuarter: s.quarter + 7,
        reward: { cashM, rdPoints: 10 },
      };
    },
  },
];

/**
 * Generates 1-2 deterministic optional side contracts for a given era using an isolated
 * seeded sub-stream so core campaign PRNG streams remain bit-identical.
 */
export function generateEraSideContracts(
  state: GameState,
  era: number,
  grantMultiplier = 1,
): SideContract[] {
  let rng = normalizeSeed(`CONTRACT-${state.seed}-${era}-${state.regionId}`);
  const activeKinds = new Set(
    (state.sideContracts ?? [])
      .filter((c) => c.status === 'offered' || c.status === 'active')
      .map((c) => c.kind),
  );

  const pool = CONTRACT_TEMPLATES.filter(
    (t) => t.minEra <= era && !activeKinds.has(t.kind) && t.isEligible(state),
  );
  if (pool.length === 0) return [];

  const countStep = nextRngStep(rng);
  rng = countStep.nextState;
  const desired = pool.length >= 2 && countStep.value >= 0.28 ? 2 : 1;

  const remaining = [...pool];
  const out: SideContract[] = [];
  for (let i = 0; i < desired && remaining.length > 0; i++) {
    const pick = nextRngStep(rng);
    rng = pick.nextState;
    const idx = Math.min(remaining.length - 1, Math.floor(pick.value * remaining.length));
    const chosen = remaining.splice(idx, 1)[0]!;
    const built = chosen.build(state, era, grantMultiplier);
    out.push({
      ...built,
      id: `cnt_e${era}_q${state.quarter}_${chosen.kind}`,
      status: 'offered',
    });
  }
  return out;
}

export function acceptSideContract(
  contracts: readonly SideContract[],
  contractId: string,
): { contracts: SideContract[]; accepted: SideContract | null } {
  let accepted: SideContract | null = null;
  const next = contracts.map((c) => {
    if (c.id === contractId && c.status === 'offered') {
      accepted = { ...c, status: 'active' };
      return accepted;
    }
    return c;
  });
  return { contracts: next, accepted };
}

/**
 * Declining an optional side contract carries strictly ZERO penalty.
 */
export function declineSideContract(
  contracts: readonly SideContract[],
  contractId: string,
): { contracts: SideContract[]; declined: boolean } {
  let declined = false;
  const next = contracts.map((c) => {
    if (c.id === contractId && (c.status === 'offered' || c.status === 'active')) {
      declined = true;
      return { ...c, status: 'declined' as const };
    }
    return c;
  });
  return { contracts: next, declined };
}

export interface ContractEvalTrigger {
  quarterTick?: boolean;
  newlyLaunchedSku?: ProductSku;
}

export interface ContractEvalResult {
  nextContracts: SideContract[];
  completedNow: SideContract[];
  cashDeltaM: number;
  rdDelta: number;
  tensionDelta: number;
  marketShareDelta: number;
  pressHypeBonus: number;
  sootheSupplyRisk: boolean;
}

/**
 * Evaluates active contracts deterministically and conserves payouts (each contract can complete at most once).
 */
export function evaluateSideContracts(
  state: GameState,
  trigger: ContractEvalTrigger = {},
): ContractEvalResult {
  const list = state.sideContracts ?? [];
  if (list.length === 0) {
    return {
      nextContracts: [],
      completedNow: [],
      cashDeltaM: 0,
      rdDelta: 0,
      tensionDelta: 0,
      marketShareDelta: 0,
      pressHypeBonus: 0,
      sootheSupplyRisk: false,
    };
  }

  const completedNow: SideContract[] = [];
  let cashDeltaM = 0;
  let rdDelta = 0;
  let tensionDelta = 0;
  let marketShareDelta = 0;
  let pressHypeBonus = 0;
  let sootheSupplyRisk = false;

  const nextContracts = list.map((c) => {
    if (c.status === 'completed' || c.status === 'declined' || c.status === 'expired') {
      return c;
    }

    // Expire unaccepted offers or overdue active contracts cleanly with zero penalty
    if (state.quarter > c.expiresQuarter) {
      return { ...c, status: 'expired' as const };
    }

    // Only accepted ('active') contracts progress and pay out rewards
    if (c.status !== 'active') {
      return c;
    }

    let progress = c.progress;

    if (c.kind === 'hold_yield' || c.kind === 'elite_yield') {
      if (trigger.quarterTick) {
        progress =
          state.yieldBreakdown.yieldPct >= c.thresholdValue && state.resources.shippedUnits > 0
            ? c.progress + 1
            : 0;
      }
    } else if (c.kind === 'calm_expansion') {
      if (trigger.quarterTick) {
        progress = state.tension <= c.thresholdValue ? c.progress + 1 : 0;
      }
    } else if (c.kind === 'cool_gpu_launch') {
      const sku = trigger.newlyLaunchedSku;
      if (
        sku &&
        (sku.architecture.computeClass === 'datacenter_gpu' ||
          sku.architecture.computeClass === 'ai_tensor_asic') &&
        sku.architecture.tdpWatts < c.thresholdValue
      ) {
        progress = 1;
      }
    } else if (c.kind === 'acclaimed_tapeout') {
      const sku = trigger.newlyLaunchedSku;
      if (sku?.pressReview && sku.pressReview.overallScore >= c.thresholdValue) {
        progress = 1;
      }
    } else if (c.kind === 'dual_source_hbm') {
      const hasDual = state.supplyChain.some(
        (m) =>
          (m.id === 'hbm_stacks' || m.id === 'noble_gases') &&
          (m.dualSourced || m.verticalIntegrated),
      );
      if (hasDual) progress = 1;
    } else if (c.kind === 'stockpile_buffer') {
      const totalBuf = Math.floor(
        state.supplyChain.reduce((acc, m) => acc + m.stockpileQuarters, 0),
      );
      progress = totalBuf;
    } else if (c.kind === 'cleanroom_standard') {
      progress = Math.round(state.resources.cleanroomScore);
    }

    if (progress >= c.target) {
      const finished: SideContract = {
        ...c,
        progress: c.target,
        status: 'completed',
      };
      completedNow.push(finished);
      cashDeltaM += c.reward.cashM ?? 0;
      rdDelta += c.reward.rdPoints ?? 0;
      tensionDelta += c.reward.tensionDelta ?? 0;
      marketShareDelta += c.reward.marketShareDelta ?? 0;
      pressHypeBonus += c.reward.pressHypeBonus ?? 0;
      if (c.reward.sootheSupplyRisk) sootheSupplyRisk = true;
      return finished;
    }

    return { ...c, progress };
  });

  // Trim old completed/declined/expired entries so HUD stays crisp
  const visible = nextContracts.filter(
    (c) =>
      c.status === 'active' ||
      c.status === 'offered' ||
      (c.status === 'completed' && state.quarter - c.createdQuarter <= 1),
  );

  return {
    nextContracts: visible.slice(0, 4),
    completedNow,
    cashDeltaM: Number(cashDeltaM.toFixed(1)),
    rdDelta: Number(rdDelta.toFixed(1)),
    tensionDelta: Number(tensionDelta.toFixed(1)),
    marketShareDelta: Number(marketShareDelta.toFixed(2)),
    pressHypeBonus,
    sootheSupplyRisk,
  };
}

/**
 * Single-source-of-truth contract settlement helper so instant completions and quarter-tick
 * completions always credit the exact same Cash, R&D, Tension, Market Share, and Supply rewards.
 */
export function applyContractEvalResult(
  state: GameState,
  evalRes: ContractEvalResult,
  tensionFloor = 0,
): GameState {
  if (evalRes.completedNow.length === 0) {
    return {
      ...state,
      sideContracts: evalRes.nextContracts,
    };
  }
  const nextCueSeq = (state.rewardCueSeq ?? 0) + 1;
  const nextSupply = evalRes.sootheSupplyRisk
    ? state.supplyChain.map((m) => ({ ...m, disruptedQuarters: 0 }))
    : state.supplyChain;
  const nextSkus =
    evalRes.pressHypeBonus > 0
      ? state.skus.map((s, idx) =>
          idx === 0
            ? { ...s, launchHype: Math.min(100, s.launchHype + evalRes.pressHypeBonus) }
            : s,
        )
      : state.skus;

  return {
    ...state,
    cashM: Number((state.cashM + evalRes.cashDeltaM).toFixed(1)),
    rdPoints: Number((state.rdPoints + evalRes.rdDelta).toFixed(1)),
    tension: Number(
      Math.max(tensionFloor, Math.min(100, state.tension + evalRes.tensionDelta)).toFixed(1),
    ),
    marketShare: Number(
      Math.max(1, Math.min(95, state.marketShare + evalRes.marketShareDelta)).toFixed(1),
    ),
    supplyChain: nextSupply,
    skus: nextSkus,
    sideContracts: evalRes.nextContracts,
    contractsCompleted: (state.contractsCompleted ?? 0) + evalRes.completedNow.length,
    rewardCueSeq: nextCueSeq,
    lastRewardCue: {
      kind: 'contract_complete',
      quarter: state.quarter,
      seq: nextCueSeq,
      label: evalRes.completedNow[0]!.title,
    },
  };
}
