import { nextRngStep } from './prng';

export type MacroPhaseId =
  | 'balanced_growth'
  | 'ai_surge'
  | 'smartphone_boom'
  | 'crypto_gpu_spike'
  | 'defense_rearmament'
  | 'inventory_glut';

export interface MacroPhaseSpec {
  id: MacroPhaseId;
  name: string;
  nickname: string;
  demandMultiplier: number; // affects wafer & SKU revenue
  gpuMsrpMultiplier: number; // extra lift/dip for GPUs & AI chips
  materialSpotMultiplier: number; // affects upstream spot cost
  rivalDistressBias: number; // higher during downturns -> takeover windows!
  tensionBias: number; // extra tension drift during defense rearmament
  summary: string;
  fabipediaId: string;
}

export const MACRO_PHASES: Record<MacroPhaseId, MacroPhaseSpec> = {
  balanced_growth: {
    id: 'balanced_growth',
    name: 'Balanced Expansion',
    nickname: 'Steady Silicon Tide',
    demandMultiplier: 1.0,
    gpuMsrpMultiplier: 1.0,
    materialSpotMultiplier: 1.0,
    rivalDistressBias: 0,
    tensionBias: 0,
    summary: 'Healthy global chip demand with predictable spot pricing and steady foundry utilization.',
    fabipediaId: 'm5_bullwhip_effect',
  },
  ai_surge: {
    id: 'ai_surge',
    name: 'AI Infrastructure Surge',
    nickname: 'Hyperscaler Gold Rush',
    demandMultiplier: 1.16,
    gpuMsrpMultiplier: 1.24,
    materialSpotMultiplier: 1.18,
    rivalDistressBias: -0.05,
    tensionBias: 0.3,
    summary: 'Cloud giants scramble for leading-edge GPUs and HBM stacks; high margins with tight upstream materials.',
    fabipediaId: 'm5_demand_forecasting',
  },
  smartphone_boom: {
    id: 'smartphone_boom',
    name: 'Consumer & Mobile Boom',
    nickname: 'Upgrade Supercycle',
    demandMultiplier: 1.12,
    gpuMsrpMultiplier: 1.04,
    materialSpotMultiplier: 1.08,
    rivalDistressBias: -0.03,
    tensionBias: 0,
    summary: 'Flagship handset and PC refresh lifts wafer volume across both mature and leading-edge nodes.',
    fabipediaId: 'm5_bullwhip_effect',
  },
  crypto_gpu_spike: {
    id: 'crypto_gpu_spike',
    name: 'Compute & GPU Spike',
    nickname: 'Scalper Fever',
    demandMultiplier: 1.1,
    gpuMsrpMultiplier: 1.28,
    materialSpotMultiplier: 1.14,
    rivalDistressBias: -0.02,
    tensionBias: 0.1,
    summary: 'Speculative compute demand drives soaring GPU street prices—watch out for the inevitable hangover!',
    fabipediaId: 'm5_inventory_glut',
  },
  defense_rearmament: {
    id: 'defense_rearmament',
    name: 'Defense Rearmament Wave',
    nickname: 'Rad-Hard Rush',
    demandMultiplier: 1.06,
    gpuMsrpMultiplier: 1.05,
    materialSpotMultiplier: 1.12,
    rivalDistressBias: 0,
    tensionBias: 0.75,
    summary: 'Allied defense ministries boost Trusted Foundry and aerospace orders while geopolitical friction warms.',
    fabipediaId: 'm5_industrial_policy',
  },
  inventory_glut: {
    id: 'inventory_glut',
    name: 'Post-Boom Inventory Glut',
    nickname: 'Chip Winter',
    demandMultiplier: 0.85,
    gpuMsrpMultiplier: 0.82,
    materialSpotMultiplier: 0.84,
    rivalDistressBias: 0.22,
    tensionBias: -0.2,
    summary: 'Warehouses overflow after over-ordering: prices soften, spot inputs drop, and struggling rivals become takeover bargains!',
    fabipediaId: 'm5_inventory_glut',
  },
};

export interface MacroEconomyState {
  phase: MacroPhaseId;
  quartersInPhase: number;
  phaseDuration: number;
  interestRatePct: number; // 2.5..7.5%
  fxTariffIndex: number; // 0.90..1.10
  subsidyWaveQuarters: number;
  forecastNextPhase: MacroPhaseId;
  forecastConfidencePct: number; // 55..94%
  headline: string;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function pickNextPhase(current: MacroPhaseId, rVal: number): MacroPhaseId {
  // Bullwhip physics: sharp booms have a strong probability of rolling into an Inventory Glut!
  if (current === 'ai_surge' || current === 'crypto_gpu_spike' || current === 'smartphone_boom') {
    if (rVal < 0.48) return 'inventory_glut';
    if (rVal < 0.72) return 'balanced_growth';
    if (rVal < 0.88) return 'defense_rearmament';
    return 'ai_surge';
  }
  if (current === 'inventory_glut') {
    if (rVal < 0.42) return 'balanced_growth';
    if (rVal < 0.7) return 'ai_surge';
    if (rVal < 0.88) return 'smartphone_boom';
    return 'defense_rearmament';
  }
  if (rVal < 0.28) return 'ai_surge';
  if (rVal < 0.5) return 'smartphone_boom';
  if (rVal < 0.68) return 'crypto_gpu_spike';
  if (rVal < 0.84) return 'defense_rearmament';
  return 'inventory_glut';
}

export function createInitialMacroEconomy(): MacroEconomyState {
  return {
    phase: 'balanced_growth',
    quartersInPhase: 1,
    phaseDuration: 4,
    interestRatePct: 4.0,
    fxTariffIndex: 1.0,
    subsidyWaveQuarters: 0,
    forecastNextPhase: 'ai_surge',
    forecastConfidencePct: 64,
    headline: 'Global silicon cycle opens in Balanced Expansion (4.0% CapEx rates).',
  };
}

export function getMacroModifiers(macro: MacroEconomyState) {
  const spec = MACRO_PHASES[macro.phase];
  // Higher interest rates slightly raise build & M&A financing costs; subsidy waves lower build cost
  const rateBuildMult = 1 + (macro.interestRatePct - 4.0) * 0.025;
  const subsidyBuildMult = macro.subsidyWaveQuarters > 0 ? 0.9 : 1.0;

  return {
    demandMultiplier: Number((spec.demandMultiplier * macro.fxTariffIndex).toFixed(3)),
    gpuMsrpMultiplier: spec.gpuMsrpMultiplier,
    materialSpotMultiplier: spec.materialSpotMultiplier,
    buildCostMultiplier: Number(clamp(rateBuildMult * subsidyBuildMult, 0.82, 1.18).toFixed(3)),
    rivalDistressBias: spec.rivalDistressBias,
    tensionBias: spec.tensionBias,
    spec,
  };
}

export function stepMacroEconomyQuarter(
  macro: MacroEconomyState,
  rngState: number,
  playerTechCount: number,
  metrologyCoverage: number,
  fastCycles = false,
): { nextMacro: MacroEconomyState; nextRngState: number } {
  let rng = rngState;
  const r1 = nextRngStep(rng);
  rng = r1.nextState;
  const r2 = nextRngStep(rng);
  rng = r2.nextState;
  const r3 = nextRngStep(rng);
  rng = r3.nextState;

  let phase = macro.phase;
  let quartersInPhase = macro.quartersInPhase + 1;
  let phaseDuration = macro.phaseDuration;
  let forecastNextPhase = macro.forecastNextPhase;
  let headline = macro.headline;

  // Transition phase when duration expires
  const effectiveDuration = fastCycles ? Math.max(1, Math.floor(phaseDuration / 2)) : phaseDuration;
  if (quartersInPhase > effectiveDuration) {
    // High forecast confidence makes the forecasted phase far more likely to materialize
    const followForecast = r1.value < macro.forecastConfidencePct / 100;
    phase = followForecast ? macro.forecastNextPhase : pickNextPhase(macro.phase, r2.value);
    quartersInPhase = 1;
    phaseDuration = fastCycles ? 2 : 3 + Math.floor(r3.value * 3); // 3-5 quarters per cycle phase (2 in Double-Speed R&D)
    forecastNextPhase = pickNextPhase(phase, (r1.value + r2.value) % 1);
    const spec = MACRO_PHASES[phase];
    headline = `Macro Shift → ${spec.name} (“${spec.nickname}”): ${spec.summary}`;
  }

  // Interest rates & FX drift gently within realistic bounds
  const rateDrift =
    phase === 'ai_surge' || phase === 'crypto_gpu_spike'
      ? 0.25
      : phase === 'inventory_glut'
        ? -0.35
        : (r2.value - 0.5) * 0.35;
  const interestRatePct = Number(clamp(macro.interestRatePct + rateDrift, 2.5, 7.5).toFixed(2));

  const fxTariffIndex = Number(
    clamp(macro.fxTariffIndex + (r3.value - 0.5) * 0.04, 0.91, 1.09).toFixed(3),
  );

  // Occasional sovereign subsidy waves during downturns or defense rearmament
  let subsidyWaveQuarters = Math.max(0, macro.subsidyWaveQuarters - 1);
  if (
    subsidyWaveQuarters === 0 &&
    (phase === 'inventory_glut' || phase === 'defense_rearmament') &&
    r1.value < 0.22
  ) {
    subsidyWaveQuarters = 3;
    headline = 'Sovereign Subsidy Wave announced! -10% CapEx build costs for 3 quarters.';
  }

  // Forecast confidence improves with R&D sophistication and metrology analytics
  const forecastConfidencePct = Math.round(
    clamp(58 + playerTechCount * 2.2 + metrologyCoverage * 10, 58, 94),
  );

  return {
    nextMacro: {
      phase,
      quartersInPhase,
      phaseDuration,
      interestRatePct,
      fxTariffIndex,
      subsidyWaveQuarters,
      forecastNextPhase,
      forecastConfidencePct,
      headline,
    },
    nextRngState: rng,
  };
}
