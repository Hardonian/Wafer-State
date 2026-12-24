import { nextRngStep } from './prng';
import type { GameState } from './types';

export type DefenseTier = 0 | 1 | 2 | 3;

export interface DefenseTierSpec {
  tier: DefenseTier;
  name: string;
  nickname: string;
  upgradeCostM: number;
  minQuarter: number;
  quarterlyContractM: number;
  tariffShieldBonus: number; // reduces tension revenue drag
  commercialRdPenalty: number; // e.g. 0.94 = -6% commercial R&D speed
  tensionDriftDelta: number; // escalates rival bloc tension
  summary: string;
  fabipediaId: string;
}

export const DEFENSE_TIERS: Record<DefenseTier, DefenseTierSpec> = {
  0: {
    tier: 0,
    name: 'Commercial Open Foundry',
    nickname: 'Civilian Only',
    upgradeCostM: 0,
    minQuarter: 1,
    quarterlyContractM: 0,
    tariffShieldBonus: 0,
    commercialRdPenalty: 1.0,
    tensionDriftDelta: 0,
    summary: 'Pure commercial silicon focus with maximum R&D speed and no defense bloc friction.',
    fabipediaId: 'defense_trusted_foundry',
  },
  1: {
    tier: 1,
    name: 'Trusted Foundry Tier I',
    nickname: 'Cleared Supplier',
    upgradeCostM: 32,
    minQuarter: 2,
    quarterlyContractM: 18,
    tariffShieldBonus: 0.08,
    commercialRdPenalty: 0.95,
    tensionDriftDelta: 0.7,
    summary: '+$18M/qtr secure defense contracts & +8% tariff shield (-5% R&D speed, +0.7 tension/qtr).',
    fabipediaId: 'defense_trusted_foundry',
  },
  2: {
    tier: 2,
    name: 'Rad-Hard Mil-Spec Line',
    nickname: 'Cosmic-Armored Silicon',
    upgradeCostM: 56,
    minQuarter: 6,
    quarterlyContractM: 34,
    tariffShieldBonus: 0.16,
    commercialRdPenalty: 0.91,
    tensionDriftDelta: 1.3,
    summary: '+$34M/qtr rad-hard aerospace revenue & +16% tariff shield (-9% R&D speed, +1.3 tension/qtr).',
    fabipediaId: 'defense_rad_hard',
  },
  3: {
    tier: 3,
    name: 'Sovereign Defense Prime',
    nickname: 'Strategic Shield Prime',
    upgradeCostM: 88,
    minQuarter: 12,
    quarterlyContractM: 54,
    tariffShieldBonus: 0.25,
    commercialRdPenalty: 0.87,
    tensionDriftDelta: 2.0,
    summary: '+$54M/qtr strategic revenue & +25% tariff shield (-13% R&D speed, +2.0 tension/qtr).',
    fabipediaId: 'defense_rad_hard',
  },
};

export const SPACE_VICTORY_LAUNCHES_REQUIRED = 2;
export const SPACE_VICTORY_MIN_YIELD = 72;

export function upgradeDefenseTier(
  state: GameState,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (state.defenseTier >= 3) return { state, ok: false, error: 'Already at max Sovereign Defense Prime.' };

  const nextTier = (state.defenseTier + 1) as DefenseTier;
  const spec = DEFENSE_TIERS[nextTier];
  if (state.quarter < spec.minQuarter) {
    return { state, ok: false, error: `Available starting Quarter ${spec.minQuarter}.` };
  }
  if (state.cashM < spec.upgradeCostM) {
    return { state, ok: false, error: `Need $${spec.upgradeCostM}M security clearance capex.` };
  }

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(spec.fabipediaId);
  if (nextTier >= 2) fabSet.add('space_cosmic_rays');

  return {
    ok: true,
    state: {
      ...state,
      cashM: Number((state.cashM - spec.upgradeCostM).toFixed(1)),
      defenseTier: nextTier,
      tension: Number(Math.min(100, state.tension + 4).toFixed(1)),
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_def_${nextTier}_${state.quarter}`,
          x: 3,
          y: 3,
          text: `${spec.nickname}!`,
          tone: 'info',
          quarter: state.quarter,
        },
      ],
    },
  };
}

export function getOrbitalLaunchSpec(state: GameState) {
  const hasLeo = state.unlockedTechs.includes('space_leo_sat');
  const hasRadComms = state.unlockedTechs.includes('space_rad_hard_comms');
  const hasOrbitalDc = state.unlockedTechs.includes('space_orbital_datacenter');
  const aegis = state.corps.find((c) => c.id === 'aegis_orbital');
  const aegisPartnerBonus =
    aegis && (aegis.acquiredByPlayer || aegis.attitude >= 35 || aegis.playerStakePct >= 30) ? 0.15 : 0;

  const costM = hasOrbitalDc ? 68 : 42;
  const baseSuccess = 0.68 + (hasRadComms ? 0.14 : 0) + (state.defenseTier >= 2 ? 0.06 : 0) + aegisPartnerBonus;
  const successProb = Math.min(0.97, baseSuccess);

  return {
    unlocked: hasLeo,
    canLaunchCore: hasOrbitalDc,
    windowOpen: hasLeo && state.launchWindowCountdown === 0,
    costM,
    successProb,
  };
}

export function launchOrbitalPayload(
  state: GameState,
): { state: GameState; ok: boolean; launched: boolean; message: string } {
  if (state.status !== 'playing') {
    return { state, ok: false, launched: false, message: 'Campaign has ended.' };
  }
  const spec = getOrbitalLaunchSpec(state);
  if (!spec.unlocked) {
    return { state, ok: false, launched: false, message: 'Research LEO Satellite Silicon first.' };
  }
  if (!spec.windowOpen) {
    return {
      state,
      ok: false,
      launched: false,
      message: `Next orbital launch window opens in ${state.launchWindowCountdown} quarter(s).`,
    };
  }
  if (state.cashM < spec.costM) {
    return { state, ok: false, launched: false, message: `Need $${spec.costM}M for orbital launch.` };
  }

  const roll = nextRngStep(state.rngState);
  const success = roll.value < spec.successProb;

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('space_launch_windows');
  if (spec.canLaunchCore) fabSet.add('space_orbital_datacenter');

  if (!success) {
    return {
      ok: true,
      launched: false,
      message: 'Rocket Scrub / Booster Delay! Launch aborted safely; next window in 2 quarters (+6 R&D telemetry).',
      state: {
        ...state,
        rngState: roll.nextState,
        cashM: Number((state.cashM - Math.round(spec.costM * 0.55)).toFixed(1)),
        rdPoints: Number((state.rdPoints + 6).toFixed(1)),
        launchWindowCountdown: 2,
        unlockedFabipedia: Array.from(fabSet),
        visualCues: [
          {
            id: `cue_launch_delay_${state.quarter}`,
            x: 4,
            y: 2,
            text: 'Rocket Delay!',
            tone: 'warning',
            quarter: state.quarter,
          },
        ],
      },
    };
  }

  const nextTotalLaunches = state.orbitalLaunches + 1;
  const nextCoreLaunches = spec.canLaunchCore ? state.orbitalCoreLaunches + 1 : state.orbitalCoreLaunches;
  const revenueRewardM = spec.canLaunchCore ? 95 : 64;
  const shareBoost = spec.canLaunchCore ? 4.5 : 2.5;

  const hitSpaceVictory =
    !state.endlessMode &&
    spec.canLaunchCore &&
    nextCoreLaunches >= SPACE_VICTORY_LAUNCHES_REQUIRED &&
    state.yieldBreakdown.yieldPct >= SPACE_VICTORY_MIN_YIELD;

  return {
    ok: true,
    launched: true,
    message: hitSpaceVictory
      ? 'ORBITAL AI DATACENTER ONLINE — SPACE HEGEMONY VICTORY ACHIEVED!'
      : spec.canLaunchCore
        ? `Orbital AI Core #${nextCoreLaunches} deployed! (+$${revenueRewardM}M, +${shareBoost}% share)`
        : `LEO Silicon Constellation launched cleanly! (+$${revenueRewardM}M, +${shareBoost}% share)`,
    state: {
      ...state,
      rngState: roll.nextState,
      cashM: Number((state.cashM - spec.costM + revenueRewardM).toFixed(1)),
      marketShare: Number(Math.min(95, state.marketShare + shareBoost).toFixed(1)),
      orbitalLaunches: nextTotalLaunches,
      orbitalCoreLaunches: nextCoreLaunches,
      launchWindowCountdown: 3,
      status: hitSpaceVictory ? 'won_space' : state.status,
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_launch_ok_${state.quarter}_${nextTotalLaunches}`,
          x: 4,
          y: 1,
          text: 'Launch Success!',
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
    },
  };
}
