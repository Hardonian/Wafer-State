import { nextRngStep } from './prng';
import type { GameState } from './types';

export type TransitLaneId = 'air_freight' | 'ocean_container' | 'secure_rail';

export interface TransitLaneSpec {
  id: TransitLaneId;
  name: string;
  nickname: string;
  costPerQuarterM: number;
  speedBonusShare: number;
  delayRisk: number;
  customsRisk: number;
  summary: string;
  fabipediaId: string;
}

export const TRANSIT_LANES: Record<TransitLaneId, TransitLaneSpec> = {
  air_freight: {
    id: 'air_freight',
    name: 'Dedicated Air Freight',
    nickname: 'Jet-Pod Express',
    costPerQuarterM: 6.5,
    speedBonusShare: 0.25,
    delayRisk: 0.04,
    customsRisk: 0.06,
    summary: 'Fastest global delivery for nitrogen-sealed FOUP pods; costly but skips ocean blockades.',
    fabipediaId: 'm4_logistics_lanes',
  },
  ocean_container: {
    id: 'ocean_container',
    name: 'Climate-Controlled Ocean',
    nickname: 'Cargo Freighter',
    costPerQuarterM: 1.8,
    speedBonusShare: 0,
    delayRisk: 0.14,
    customsRisk: 0.12,
    summary: 'Cheapest bulk shipping, vulnerable to typhoon swells, port strikes, and maritime chokepoints.',
    fabipediaId: 'm4_logistics_lanes',
  },
  secure_rail: {
    id: 'secure_rail',
    name: 'Secure Regional Rail & Convoy',
    nickname: 'Armored Express',
    costPerQuarterM: 3.6,
    speedBonusShare: 0.12,
    delayRisk: 0.07,
    customsRisk: 0.04,
    summary: 'Balanced regional ESD-shielded rail with minimal customs friction and steady cadence.',
    fabipediaId: 'm4_logistics_lanes',
  },
};

export interface LogisticsState {
  activeLane: TransitLaneId;
  esdCleanroomPackagingTier: 1 | 2 | 3; // reduces transit damage/defect spikes
  customsHoldQuarters: number;
  portStrikeQuarters: number;
  lastAlert: string | null;
}

export function createInitialLogistics(): LogisticsState {
  return {
    activeLane: 'secure_rail',
    esdCleanroomPackagingTier: 1,
    customsHoldQuarters: 0,
    portStrikeQuarters: 0,
    lastAlert: null,
  };
}

export function setTransitLane(state: GameState, lane: TransitLaneId): GameState {
  if (state.status !== 'playing') return state;
  if (!Object.prototype.hasOwnProperty.call(TRANSIT_LANES, lane)) return state;
  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('m4_logistics_lanes');
  return {
    ...state,
    logistics: {
      ...state.logistics,
      activeLane: lane,
    },
    unlockedFabipedia: Array.from(fabSet),
  };
}

export function upgradeEsdPackaging(
  state: GameState,
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') {
    return { state, ok: false, message: 'Campaign has ended.' };
  }
  const cur = state.logistics.esdCleanroomPackagingTier;
  if (cur >= 3) return { state, ok: false, message: 'ESD & FOUP Nitrogen Pods already at Tier 3.' };
  const costM = cur === 1 ? 22 : 36;
  if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M for Tier ${cur + 1} ESD pods.` };
  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('m4_foup_pods');

  return {
    ok: true,
    message: `Upgraded FOUP & ESD Shipping Pods to Tier ${cur + 1}! (-4% transit defect loss).`,
    state: {
      ...state,
      cashM: Number((state.cashM - costM).toFixed(1)),
      logistics: {
        ...state.logistics,
        esdCleanroomPackagingTier: (cur + 1) as 2 | 3,
      },
      unlockedFabipedia: Array.from(fabSet),
    },
  };
}

export function stepLogisticsQuarter(
  logistics: LogisticsState,
  rngState: number,
  tension: number,
): { nextLogistics: LogisticsState; revenuePenaltyMult: number; nextRngState: number } {
  const lane = TRANSIT_LANES[logistics.activeLane];
  const r1 = nextRngStep(rngState);
  let rng = r1.nextState;

  let customsHold = Math.max(0, logistics.customsHoldQuarters - 1);
  let portStrike = Math.max(0, logistics.portStrikeQuarters - 1);
  let alert: string | null = null;

  const tensionScale = tension > 60 ? 1.5 : 1.0;
  if (customsHold === 0 && r1.value < lane.customsRisk * tensionScale * 0.45) {
    customsHold = 1;
    alert = `Customs inspection hold on ${lane.nickname} shipment (-10% revenue this quarter).`;
  } else if (
    logistics.activeLane === 'ocean_container' &&
    portStrike === 0 &&
    r1.value > 1 - lane.delayRisk * 0.5
  ) {
    portStrike = 2;
    alert = 'Port congestion delayed Ocean Freighter containers (-12% throughput).';
  }

  const revenuePenaltyMult =
    (customsHold > 0 ? 0.9 : 1.0) * (portStrike > 0 ? 0.88 : 1.0);

  return {
    nextLogistics: {
      ...logistics,
      customsHoldQuarters: customsHold,
      portStrikeQuarters: portStrike,
      lastAlert: alert,
    },
    revenuePenaltyMult,
    nextRngState: rng,
  };
}
