import type { MegaCorpState } from './corps';
import type { GameState } from './types';

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

export function getStakePurchaseCostM(corp: MegaCorpState, stakeStepPct = 15): number {
  const safeStep = clamp(Math.round(stakeStepPct), 5, 60);
  const distressDiscount = corp.distressed ? 0.84 : 1.0;
  return Math.max(15, Math.round(corp.marketCapM * (safeStep / 100) * distressDiscount));
}

export function getTakeoverCostM(
  corp: MegaCorpState,
  opts?: { interestRatePct?: number; hasActiveDebt?: boolean },
): number {
  const remainingFrac = Math.max(0.1, (100 - corp.playerStakePct) / 100);
  // Distressed targets accept a gentle 10% premium; healthy targets demand 28% hostile premium
  const premium = corp.distressed ? 1.1 : corp.attitude >= 25 ? 1.16 : 1.28;
  // Macro interest-rate & active bridge-debt leverage financing risk on M&A buyouts
  const rate = clamp(opts?.interestRatePct ?? 4.0, 2.5, 12.0);
  const leverageSpread = 1 + Math.max(0, (rate - 4.0) * 0.03) + (opts?.hasActiveDebt ? 0.06 : 0);
  return Math.max(45, Math.round(corp.marketCapM * remainingFrac * premium * leverageSpread));
}

export function buyCorpStake(
  state: GameState,
  corpId: string,
  stepPct = 15,
): { state: GameState; ok: boolean; error?: string; message?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!Number.isFinite(stepPct) || stepPct <= 0) {
    return { state, ok: false, error: 'Invalid equity stake percentage.' };
  }
  const safeStep = clamp(Math.round(stepPct), 5, 60);
  const corp = state.corps.find((c) => c.id === corpId);
  if (!corp) return { state, ok: false, error: 'Corporation not found.' };
  if (corp.acquiredByPlayer) return { state, ok: false, error: 'Already 100% owned.' };
  if (corp.playerStakePct >= 60) {
    return { state, ok: false, error: 'Use Hostile Takeover to acquire remaining control.' };
  }

  const cost = getStakePurchaseCostM(corp, safeStep);
  if (state.cashM < cost) {
    return { state, ok: false, error: `Need $${cost}M to buy ${safeStep}% stake.` };
  }

  const nextStake = Math.min(60, corp.playerStakePct + safeStep);
  const unlockedLock =
    corp.sector === 'optics_supply' && nextStake >= 30 && !corp.supplierPriorityLock;

  const nextCorps = state.corps.map((c) =>
    c.id === corpId
      ? {
          ...c,
          playerStakePct: nextStake,
          supplierPriorityLock: c.sector === 'optics_supply' && nextStake >= 30 ? true : c.supplierPriorityLock,
          attitude: clamp(c.attitude + (c.attitude >= 0 ? 6 : -4), -100, 100),
        }
      : c,
  );

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('corp_antitrust_ma');
  if (unlockedLock) fabSet.add('corp_vertical_integration');

  return {
    ok: true,
    message: unlockedLock
      ? `Bought ${stepPct}% of ${corp.name} (${nextStake}% total) — Supplier Priority Lock activated!`
      : `Acquired ${stepPct}% equity stake in ${corp.name} (${nextStake}% total).`,
    state: {
      ...state,
      cashM: Number((state.cashM - cost).toFixed(1)),
      corps: nextCorps,
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_stake_${corpId}_${state.quarter}_${nextStake}`,
          x: 3,
          y: 2,
          text: unlockedLock ? 'Supplier Locked!' : `${nextStake}% Stake`,
          tone: 'info',
          quarter: state.quarter,
        },
      ],
    },
  };
}

export function sellCorpStake(
  state: GameState,
  corpId: string,
  stepPct = 15,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!Number.isFinite(stepPct) || stepPct <= 0) {
    return { state, ok: false, error: 'Invalid equity stake percentage.' };
  }
  const safeStep = clamp(Math.round(stepPct), 5, 60);
  const corp = state.corps.find((c) => c.id === corpId);
  if (!corp || corp.acquiredByPlayer || corp.playerStakePct < safeStep) {
    return { state, ok: false, error: 'No minority stake available to liquidate.' };
  }
  // Apply matching distress discount + 10% liquidation spread so buy->sell in same turn can never arbitrage cash
  const buyEquivalent = getStakePurchaseCostM(corp, safeStep);
  const distressMult = corp.distressed ? 0.84 : 1.0;
  const rawProceeds = Math.round(corp.marketCapM * (safeStep / 100) * distressMult * 0.9);
  const proceeds = Math.max(5, Math.min(buyEquivalent - 1, rawProceeds));
  const nextStake = Math.max(0, corp.playerStakePct - safeStep);
  const nextCorps = state.corps.map((c) =>
    c.id === corpId
      ? {
          ...c,
          playerStakePct: nextStake,
          supplierPriorityLock: c.sector === 'optics_supply' && nextStake >= 30,
        }
      : c,
  );

  return {
    ok: true,
    state: {
      ...state,
      cashM: Number((state.cashM + proceeds).toFixed(1)),
      corps: nextCorps,
      visualCues: [
        {
          id: `cue_sell_${corpId}_${state.quarter}`,
          x: 3,
          y: 2,
          text: `+$${proceeds}M Equity`,
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
    },
  };
}

export function launchHostileTakeover(
  state: GameState,
  corpId: string,
): { state: GameState; ok: boolean; error?: string; message?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  const corp = state.corps.find((c) => c.id === corpId);
  if (!corp) return { state, ok: false, error: 'Corporation not found.' };
  if (corp.acquiredByPlayer) return { state, ok: false, error: 'Already acquired.' };

  const cost = getTakeoverCostM(corp, {
    interestRatePct: state.macro?.interestRatePct,
    hasActiveDebt: state.bridgeLoanQuartersLeft > 0,
  });
  if (state.cashM < cost) {
    return { state, ok: false, error: `Need $${cost}M to complete takeover of ${corp.name}.` };
  }

  // Antitrust & diplomatic friction from mega-mergers (+2 extra scrutiny on leveraged debt buyouts)
  const baseTensionHit = corp.sector === 'foundry' ? 9 : corp.sector === 'optics_supply' ? 11 : 6;
  const tensionHit = baseTensionHit + (state.bridgeLoanQuartersLeft > 0 ? 2 : 0);
  const shareBoost = corp.sector === 'foundry' ? 5.5 : 2.0;

  const nextCorps = state.corps.map((c) =>
    c.id === corpId
      ? {
          ...c,
          playerStakePct: 100,
          acquiredByPlayer: true,
          supplierPriorityLock: true,
          distressed: false,
          attitude: 100,
          posture: 'Partner' as const,
        }
      : c,
  );

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('corp_antitrust_ma');
  fabSet.add('corp_vertical_integration');

  return {
    ok: true,
    message: `Acquired ${corp.name} for $${cost}M! ${corp.perkSummary}`,
    state: {
      ...state,
      cashM: Number((state.cashM - cost).toFixed(1)),
      tension: Number(clamp(state.tension + tensionHit, 0, 100).toFixed(1)),
      marketShare: Number(clamp(state.marketShare + shareBoost, 1, 95).toFixed(1)),
      corps: nextCorps,
      incomingTakeoverBid:
        state.incomingTakeoverBid?.corpId === corpId ? null : state.incomingTakeoverBid,
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_acq_${corpId}_${state.quarter}`,
          x: 2,
          y: 2,
          text: `Acquired ${corp.name.split(' ')[0]}!`,
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
    },
  };
}

export function defendHostileBid(
  state: GameState,
  defense: 'poison_pill' | 'sovereign_veto',
): { state: GameState; ok: boolean; error?: string; message?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  const bid = state.incomingTakeoverBid;
  if (!bid) return { state, ok: false, error: 'No active hostile takeover bid.' };

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('corp_poison_pill');

  if (defense === 'poison_pill') {
    const costM = 34;
    return {
      ok: true,
      message: `Poison Pill triggered! Diluted shares blocked ${bid.corpName}'s hostile bid (-$${costM}M).`,
      state: {
        ...state,
        cashM: Number((state.cashM - costM).toFixed(1)),
        incomingTakeoverBid: null,
        unlockedFabipedia: Array.from(fabSet),
        activeEffects: [
          ...state.activeEffects,
          {
            id: `eff_poison_pill_${state.quarter}`,
            sourceEventId: bid.corpId,
            label: 'Poison Pill Share Dilution',
            remainingQuarters: 2,
            delayQuarters: 0,
            modifiers: { revenueMultiplier: 0.92 },
          },
        ],
        visualCues: [
          {
            id: `cue_pill_${state.quarter}`,
            x: 3,
            y: 2,
            text: 'Poison Pill Fired!',
            tone: 'warning',
            quarter: state.quarter,
          },
        ],
      },
    };
  }

  // Sovereign Veto: zero cash cost, escalates diplomatic tension slightly
  return {
    ok: true,
    message: `Sovereign National Security Veto blocked ${bid.corpName}'s raid! (+10 Tension).`,
    state: {
      ...state,
      tension: Number(clamp(state.tension + 10, 0, 100).toFixed(1)),
      incomingTakeoverBid: null,
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_veto_${state.quarter}`,
          x: 3,
          y: 2,
          text: 'Sovereign Veto!',
          tone: 'info',
          quarter: state.quarter,
        },
      ],
    },
  };
}
