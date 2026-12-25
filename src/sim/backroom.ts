import { createInitialStreakState, recordAuditIncident } from './gamification';
import { nextRngStep } from './prng';
import type { GameState } from './types';

export type BackroomDealId =
  | 'quiet_export_waiver'
  | 'gray_shell_routing'
  | 'cross_license_truce'
  | 'offbook_subsidy_swap'
  | 'non_poach_pact'
  | 'leaked_benchmark_plant'
  | 'nda_hush_settlement';

export interface BackroomDealSpec {
  id: BackroomDealId;
  name: string;
  nickname: string;
  costM: number;
  auditHeatGain: number;
  tensionDelta: number;
  summary: string;
  exposureRiskNote: string;
  fabipediaId: string;
}

export const BACKROOM_DEALS: Record<BackroomDealId, BackroomDealSpec> = {
  quiet_export_waiver: {
    id: 'quiet_export_waiver',
    name: 'Quiet Export Waiver',
    nickname: 'Backchannel Permit',
    costM: 18,
    auditHeatGain: 14,
    tensionDelta: -8,
    summary: 'Bypass tariff drag for 3 quarters (+14% export revenue & -8 Tension immediately).',
    exposureRiskNote: '+14 Audit Heat; hearing cancels waiver and fines -$36M.',
    fabipediaId: 'm4_backroom_deals',
  },
  gray_shell_routing: {
    id: 'gray_shell_routing',
    name: 'Gray-Market Shell Routing',
    nickname: 'Freeport Detour',
    costM: 10,
    auditHeatGain: 26,
    tensionDelta: 6,
    summary: 'Route high-margin AI GPUs via shell broker (+$64M instant cash, +22% revenue for 2 qtrs).',
    exposureRiskNote: '+26 Audit Heat — high whistleblower & export tribunal exposure!',
    fabipediaId: 'm4_backroom_deals',
  },
  cross_license_truce: {
    id: 'cross_license_truce',
    name: 'Cross-License Truce',
    nickname: 'Patent Handshake',
    costM: 22,
    auditHeatGain: 8,
    tensionDelta: -5,
    summary: 'Quietly settle patent disputes with rival CEOs (+18 R&D & +15 attitude with Foundries).',
    exposureRiskNote: 'Low +8 Audit Heat (antitrust scrutiny if repeated).',
    fabipediaId: 'corp_antitrust_ma',
  },
  offbook_subsidy_swap: {
    id: 'offbook_subsidy_swap',
    name: 'Off-Book Subsidy Swap',
    nickname: 'Silent Tax Rebate',
    costM: 0,
    auditHeatGain: 18,
    tensionDelta: 3,
    summary: 'Trade quiet local hiring pledges for +$48M immediate rebate & -12% build cost for 3 qtrs.',
    exposureRiskNote: '+18 Audit Heat; public audit triggers reputation hit.',
    fabipediaId: 'event_subsidy_acts',
  },
  non_poach_pact: {
    id: 'non_poach_pact',
    name: 'Non-Poach Gentlemen’s Pact',
    nickname: 'Talent Freeze',
    costM: 14,
    auditHeatGain: 16,
    tensionDelta: 0,
    summary: 'Freeze rival scientist poaching attempts for 4 quarters & clear active poach alerts.',
    exposureRiskNote: '+16 Audit Heat — illegal antitrust collusion if leaked!',
    fabipediaId: 'm4_whistleblower_audits',
  },
  leaked_benchmark_plant: {
    id: 'leaked_benchmark_plant',
    name: 'Leaked Benchmark Media Plant',
    nickname: 'Whisper Campaign',
    costM: 15,
    auditHeatGain: 15,
    tensionDelta: 2,
    summary: 'Depress rival foundry stock (-15% market cap) and lift your market share +2.2%.',
    exposureRiskNote: '+15 Audit Heat; libel fine if traced back.',
    fabipediaId: 'm4_sku_lifecycle',
  },
  nda_hush_settlement: {
    id: 'nda_hush_settlement',
    name: 'NDA Hush Settlement',
    nickname: 'Sweep Under Rug',
    costM: 26,
    auditHeatGain: -22,
    tensionDelta: -3,
    summary: 'Quietly settle pending compliance & whistleblower risks (-22 Audit Heat immediately).',
    exposureRiskNote: 'Cools Audit Exposure cleanly at high cash cost.',
    fabipediaId: 'm4_whistleblower_audits',
  },
};

export const BACKROOM_DEAL_LIST: BackroomDealSpec[] = Object.values(BACKROOM_DEALS);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function executeBackroomDeal(
  state: GameState,
  dealId: BackroomDealId,
): { state: GameState; ok: boolean; exposed: boolean; message: string } {
  if (state.status !== 'playing') {
    return { state, ok: false, exposed: false, message: 'Campaign has ended.' };
  }
  if (!Object.prototype.hasOwnProperty.call(BACKROOM_DEALS, dealId)) {
    return { state, ok: false, exposed: false, message: 'Unknown backroom deal.' };
  }
  const spec = BACKROOM_DEALS[dealId];
  const cooldowns = state.backroomCooldowns ?? {};
  if ((cooldowns[dealId] ?? 0) > 0) {
    return {
      state,
      ok: false,
      exposed: false,
      message: `${spec.name} is cooling down (${cooldowns[dealId]} qtr${cooldowns[dealId] === 1 ? '' : 's'} left).`,
    };
  }
  if (dealId !== 'nda_hush_settlement' && (cooldowns['_offensive'] ?? 0) > 0) {
    return {
      state,
      ok: false,
      exposed: false,
      message: 'Only 1 shadow backroom deal can be brokered per quarter to avoid immediate audit freeze.',
    };
  }
  if (state.cashM < spec.costM) {
    return { state, ok: false, exposed: false, message: `Need $${spec.costM}M for this deal.` };
  }

  let rng = state.rngState;
  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(spec.fabipediaId);
  fabSet.add('m4_backroom_deals');

  const rawNextHeat = clamp(state.auditHeat + spec.auditHeatGain, 0, 100);
  // Hushing high audit exposure (>=35) leaves a residual paper trail (floor 6) + slight suspicion trace
  const nextAuditHeat =
    dealId === 'nda_hush_settlement' && state.auditHeat >= 35
      ? Math.max(6, rawNextHeat)
      : rawNextHeat;
  const nextSuspicion =
    dealId === 'nda_hush_settlement' && state.auditHeat >= 35
      ? clamp(state.suspicion + 2, 0, 100)
      : state.suspicion;
  let cashDelta = -spec.costM;
  let rdDelta = 0;
  let shareDelta = 0;
  let nextNonPoach = state.nonPoachQuarters;
  let nextEffects = [...state.activeEffects];
  let nextCorps = [...state.corps];
  let nextScientists = [...state.scientists];

  switch (dealId) {
    case 'quiet_export_waiver':
      nextEffects.push({
        id: `br_waiver_${state.quarter}`,
        sourceEventId: 'backroom',
        label: 'Quiet Export Waiver',
        remainingQuarters: 3,
        delayQuarters: 0,
        modifiers: { revenueMultiplier: 1.14 },
      });
      break;
    case 'gray_shell_routing':
      cashDelta += 64;
      nextEffects.push({
        id: `br_shell_${state.quarter}`,
        sourceEventId: 'backroom',
        label: 'Gray-Market Shell Margin',
        remainingQuarters: 2,
        delayQuarters: 0,
        modifiers: { revenueMultiplier: 1.22 },
      });
      break;
    case 'cross_license_truce':
      rdDelta += 18;
      nextCorps = nextCorps.map((c) =>
        c.sector === 'foundry' ? { ...c, attitude: clamp(c.attitude + 15, -100, 100) } : c,
      );
      break;
    case 'offbook_subsidy_swap':
      cashDelta += 48;
      nextEffects.push({
        id: `br_sub_${state.quarter}`,
        sourceEventId: 'backroom',
        label: 'Off-Book Build Rebate',
        remainingQuarters: 3,
        delayQuarters: 0,
        modifiers: { buildCostMultiplier: 0.88 },
      });
      break;
    case 'non_poach_pact':
      nextNonPoach = Math.max(nextNonPoach, 4);
      nextScientists = nextScientists.map((s) => ({ ...s, poachAlertActive: false }));
      break;
    case 'leaked_benchmark_plant':
      shareDelta += 2.2;
      nextCorps = nextCorps.map((c) =>
        c.sector === 'foundry' && !c.acquiredByPlayer
          ? {
              ...c,
              marketCapM: Math.max(95, Math.round(c.marketCapM * 0.88)),
              sharePrice: Number(Math.max(12, c.sharePrice * 0.88).toFixed(1)),
            }
          : c,
      );
      break;
    case 'nda_hush_settlement':
      break;
  }

  // Exposure check: if Audit Heat is elevated (>= 58) and this isn't an NDA hush
  let exposed = false;
  let extraMsg = '';
  if (dealId !== 'nda_hush_settlement' && nextAuditHeat >= 58) {
    const roll = nextRngStep(rng);
    rng = roll.nextState;
    const avgLeakFactor =
      state.characters.filter((c) => c.loyalty < 45).length * 0.04;
    const exposeProb = clamp((nextAuditHeat - 50) / 85 + avgLeakFactor, 0.08, 0.85);
    if (roll.value < exposeProb) {
      exposed = true;
      cashDelta -= 42;
      shareDelta -= 2.5;
      extraMsg = ' EXPOSED! Regulatory Hearing fined -$42M, Tension +14, Share -2.5%!';
      fabSet.add('m4_whistleblower_audits');
    }
  }

  const nextCooldowns: Record<string, number> = {
    ...cooldowns,
    [dealId]:
      dealId === 'nda_hush_settlement'
        ? 3
        : dealId === 'non_poach_pact'
          ? 5
          : dealId === 'offbook_subsidy_swap'
            ? 4
            : 3,
    ...(dealId !== 'nda_hush_settlement' ? { _offensive: 1 } : {}),
  };

  return {
    ok: true,
    exposed,
    message: `${spec.name} executed.${extraMsg}`,
    state: {
      ...state,
      rngState: rng,
      cashM: Number((state.cashM + cashDelta).toFixed(1)),
      rdPoints: Number((state.rdPoints + rdDelta).toFixed(1)),
      marketShare: Number(clamp(state.marketShare + shareDelta, 1, 95).toFixed(1)),
      tension: Number(clamp(state.tension + spec.tensionDelta + (exposed ? 14 : 0), 0, 100).toFixed(1)),
      auditHeat: exposed ? Math.max(25, nextAuditHeat - 25) : nextAuditHeat,
      suspicion: nextSuspicion,
      nonPoachQuarters: nextNonPoach,
      activeEffects: nextEffects,
      corps: nextCorps,
      scientists: nextScientists,
      backroomCooldowns: nextCooldowns,
      unlockedFabipedia: Array.from(fabSet),
      streaks: exposed
        ? recordAuditIncident(state.streaks ?? createInitialStreakState())
        : state.streaks,
      visualCues: [
        {
          id: `cue_br_${dealId}_${state.quarter}`,
          x: 3,
          y: 3,
          text: exposed ? 'Audit Scandal!' : `${spec.nickname}!`,
          tone: exposed ? 'danger' : 'warning',
          quarter: state.quarter,
        },
      ],
    },
  };
}
