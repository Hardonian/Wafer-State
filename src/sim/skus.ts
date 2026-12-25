import { evaluateSideContracts } from './contracts';
import {
  createInitialStreakState,
  recordSkuTapeOutStreak,
} from './gamification';
import {
  COMPUTE_CLASSES,
  type ComputeClassId,
  type MemoryTier,
  type PackagingLayout,
  type SiliconArchitecture,
  getEffectiveDieAreaCm2,
  getMemoryCostAndPerfBonus,
} from './hardware';
import { getMutatorModifiers } from './mutators';
import { TECH_BY_ID } from './techTree';
import type { GameState } from './types';
import { NODE_ORDER, murphyPoissonYield } from './yieldPhysics';

export type AllocationTarget = 'cloud' | 'consumer' | 'defense' | 'space' | 'export';

export interface DieBinSplit {
  flagshipPct: number; // 100% cores intact
  proPct: number; // 85% cores harvested
  mainstreamPct: number; // 65% cores harvested
  budgetPct: number; // 45% cores harvested
  scrapPct: number; // dead silicon
}

export interface PressReviewCard {
  outletName: string;
  overallScore: number; // 1.0..10.0
  speedScore: number; // 1..10
  thermalScore: number; // 1..10
  driverScore: number; // 1..10
  valueScore: number; // 1..10
  thermalThrottlePct: number; // 0..40%
  driverReadinessPct: number; // 35..100%
  bottleneckVerdict: string;
}

export interface ProductSku {
  id: string;
  architecture: SiliconArchitecture;
  msrpMultiplier: number; // 0.8 (value) .. 1.35 (scalper/premium)
  allocation: AllocationTarget;
  rmaBufferPct: number; // 2..12% warranty buffer
  launchHype: number; // 0..100 decays over lifecycle
  benchmarkCrown: boolean;
  marketPhase: 'launch_hype' | 'peak_demand' | 'oversupply' | 'end_of_life';
  binSplit: DieBinSplit;
  pressReview?: PressReviewCard;
  quarterlyRevenueM: number;
  active: boolean;
}

/**
 * Clean-room Silicon Empire inspired Bottleneck Inspector & Fictional Tech Press Review:
 * Evaluates thermal throttling (TDP vs cooling envelope), driver/compiler ecosystem maturity,
 * die binning yield, and MSRP value to output an actionable plain-English verdict.
 */
export function evaluateSkuBottleneckAndPress(params: {
  computeClass: ComputeClassId;
  nodeTier: SiliconArchitecture['nodeTier'];
  tdpWatts: number;
  clockBoostPct?: number; // -15..+30%
  layout: PackagingLayout;
  memoryTier: MemoryTier;
  msrpMultiplier: number;
  flagshipPct: number;
  hasCryoCoolingTech: boolean;
  hasThermalScientist: boolean;
  hasCompilerScientist: boolean;
  unlockedTechCount: number;
}): PressReviewCard {
  const spec = COMPUTE_CLASSES[params.computeClass];
  const nodeOrd = NODE_ORDER.indexOf(params.nodeTier);
  const boost = params.clockBoostPct ?? 0;

  // Higher clocks & older nodes push real wattage up; Cryo-Cooling + Thermal Engineer raise safe envelope
  const nodePowerPenalty = Math.max(0.75, 1.24 - nodeOrd * 0.08);
  const effectiveTdpW = Math.round(params.tdpWatts * (1 + boost * 0.015) * nodePowerPenalty);
  const coolingEnvelopeW = Math.round(
    spec.segmentCoolingEnvelopeW *
      (params.hasCryoCoolingTech ? 1.2 : 1.0) *
      (params.hasThermalScientist ? 1.12 : 1.0),
  );

  const excessRatio = Math.max(0, (effectiveTdpW - coolingEnvelopeW) / Math.max(10, coolingEnvelopeW));
  const thermalThrottlePct = Math.min(40, Math.round(excessRatio * 95));

  // Driver & Software Ecosystem readiness (35..100%)
  const driverReadinessPct = Math.min(
    100,
    Math.round(
      52 +
        params.unlockedTechCount * 3.8 +
        (params.hasCompilerScientist ? 24 : 0) +
        (params.computeClass === 'desktop_server_cpu' || params.computeClass === 'mobile_soc' ? 10 : 0),
    ),
  );

  const memBonus = params.memoryTier === 'hbm4_class' ? 1.4 : params.memoryTier === 'hbm3e_class' ? 0.8 : 0;
  const speedScore = Number(
    Math.max(
      2.5,
      Math.min(
        10,
        4.6 + nodeOrd * 0.8 + boost * 0.04 + memBonus - thermalThrottlePct * 0.09,
      ),
    ).toFixed(1),
  );
  const thermalScore = Number(
    Math.max(2.0, Math.min(10, 9.4 - thermalThrottlePct * 0.19)).toFixed(1),
  );
  const driverScore = Number(
    Math.max(3.0, Math.min(10, driverReadinessPct / 10)).toFixed(1),
  );
  const valueScore = Number(
    Math.max(
      2.5,
      Math.min(10, 8.8 - (params.msrpMultiplier - 1.0) * 8.5 + (params.flagshipPct >= 55 ? 0.8 : -0.4)),
    ).toFixed(1),
  );

  const overallScore = Number(
    ((speedScore * 0.32 + thermalScore * 0.26 + driverScore * 0.22 + valueScore * 0.2)).toFixed(1),
  );

  const outletName =
    params.computeClass === 'datacenter_gpu' || params.computeClass === 'ai_tensor_asic'
      ? 'Cloud Silicon Wire'
      : params.computeClass === 'mobile_soc'
        ? 'Pocket Thermal Review'
        : 'BenchMark Lab Daily';

  let bottleneckVerdict = '';
  if (thermalThrottlePct >= 14) {
    bottleneckVerdict = `Fast on paper, throttled -${thermalThrottlePct}% in buyer chassis (${effectiveTdpW}W vs ${coolingEnvelopeW}W limit) — cut TDP/clock or unlock Liquid Cooling!`;
  } else if (driverReadinessPct < 70) {
    bottleneckVerdict = `Strong raw silicon held back by immature drivers (${driverReadinessPct}%) — recruit the AI/Tensor Compiler Lead to unlock full workload speed.`;
  } else if (params.flagshipPct < 38) {
    bottleneckVerdict = `High defect scrap hurts flagship volume (${params.flagshipPct}% top bin) — switch to 3D Hybrid Chiplets or clean up dust/cooling first.`;
  } else if (params.msrpMultiplier > 1.18) {
    bottleneckVerdict = `Impressive engineering, though aggressive pricing (${Math.round(params.msrpMultiplier * 100)}% MSRP) drew buyer pushback.`;
  } else if (overallScore >= 8.4) {
    bottleneckVerdict = `Editor's Choice! Cool ${effectiveTdpW}W thermals, polished ${driverReadinessPct}% drivers, and standout perf-per-watt.`;
  } else {
    bottleneckVerdict = `Solid, dependable ${params.nodeTier} release with balanced ${effectiveTdpW}W thermals and steady buyer fit.`;
  }

  return {
    outletName,
    overallScore,
    speedScore,
    thermalScore,
    driverScore,
    valueScore,
    thermalThrottlePct,
    driverReadinessPct,
    bottleneckVerdict,
  };
}

/**
 * Authentic semiconductor die-binning physics:
 * Full-die Murphy yield determines Flagship (100% cores), while partial defects
 * are harvested into Pro (85%), Mainstream (65%), and Budget (45%) SKUs instead of 100% scrap.
 */
export function computeDieBinning(
  effectiveDefectDensity: number,
  dieAreaMm2: number,
  layout: PackagingLayout,
): DieBinSplit {
  const areaCm2 = getEffectiveDieAreaCm2(dieAreaMm2, layout);
  const fullYield = murphyPoissonYield(effectiveDefectDensity, areaCm2);
  // Smaller functional core area survives defects for lower bins
  const proYield = murphyPoissonYield(effectiveDefectDensity, areaCm2 * 0.72);
  const mainYield = murphyPoissonYield(effectiveDefectDensity, areaCm2 * 0.48);
  const budgetYield = murphyPoissonYield(effectiveDefectDensity, areaCm2 * 0.28);

  const flagship = Math.round(fullYield * 100);
  const pro = Math.max(0, Math.round((proYield - fullYield) * 100));
  const mainstream = Math.max(0, Math.round((mainYield - proYield) * 100));
  const budget = Math.max(0, Math.round((budgetYield - mainYield) * 100));
  const harvested = Math.min(99, flagship + pro + mainstream + budget);
  const scrap = Math.max(1, 100 - harvested);

  return {
    flagshipPct: flagship,
    proPct: pro,
    mainstreamPct: mainstream,
    budgetPct: budget,
    scrapPct: scrap,
  };
}

export function createStarterSkus(effectiveDefectDensity: number): ProductSku[] {
  const arch: SiliconArchitecture = {
    id: 'arch_starter_cpu',
    codename: 'Kodiak-CX 2800',
    computeClass: 'desktop_server_cpu',
    nodeTier: '28nm',
    dieAreaMm2: 240,
    layout: 'monolithic',
    memoryTier: 'gddr_class',
    tdpWatts: 125,
    launchedQuarter: 1,
  };
  const binSplit = computeDieBinning(effectiveDefectDensity, arch.dieAreaMm2, arch.layout);
  return [
    {
      id: 'sku_starter_1',
      architecture: arch,
      msrpMultiplier: 1.0,
      allocation: 'consumer',
      rmaBufferPct: 5,
      launchHype: 62,
      benchmarkCrown: false,
      marketPhase: 'peak_demand',
      binSplit,
      quarterlyRevenueM: 8.5,
      active: true,
    },
  ];
}

export function evaluateSkuPortfolio(
  skus: readonly ProductSku[],
  effectiveDefectDensity: number,
  shippedUnits: number,
  quarter: number,
  gpuRevenueMult: number,
  hbmAvailable: boolean,
): { updatedSkus: ProductSku[]; bonusRevenueM: number; benchmarkShareBonus: number } {
  const activeSkus = skus.filter((s) => s.active);
  if (activeSkus.length === 0) {
    return { updatedSkus: [...skus], bonusRevenueM: 0, benchmarkShareBonus: 0 };
  }

  // Cannibalization penalty if launching 4+ overlapping SKUs at once
  const cannibalizationFactor = activeSkus.length > 3 ? Math.max(0.76, 1 - (activeSkus.length - 3) * 0.08) : 1.0;

  let bonusRevenueM = 0;
  let benchmarkShareBonus = 0;

  const updatedSkus = skus.map((sku) => {
    if (!sku.active) return sku;
    const spec = COMPUTE_CLASSES[sku.architecture.computeClass];
    const mem = getMemoryCostAndPerfBonus(sku.architecture.memoryTier);
    const binSplit = computeDieBinning(
      effectiveDefectDensity,
      sku.architecture.dieAreaMm2,
      sku.architecture.layout,
    );

    // Weighted blended value across harvested bins (Flagship 1.0, Pro 0.72, Mainstream 0.46, Budget 0.25)
    const blendedBinValue =
      (binSplit.flagshipPct * 1.0 +
        binSplit.proPct * 0.72 +
        binSplit.mainstreamPct * 0.46 +
        binSplit.budgetPct * 0.25) /
      100;

    const age = Math.max(0, quarter - sku.architecture.launchedQuarter);
    const marketPhase: ProductSku['marketPhase'] =
      age <= 2
        ? 'launch_hype'
        : age <= 7
          ? 'peak_demand'
          : age <= 11
            ? 'oversupply'
            : 'end_of_life';

    const phaseMult =
      marketPhase === 'launch_hype'
        ? 1.24
        : marketPhase === 'peak_demand'
          ? 1.05
          : marketPhase === 'oversupply'
            ? 0.82
            : 0.58;

    const nodeRank = NODE_ORDER.indexOf(sku.architecture.nodeTier);
    const benchmarkCrown = nodeRank >= 3 && binSplit.flagshipPct >= 42 && age <= 6;
    if (benchmarkCrown) benchmarkShareBonus += 0.35;

    // Pricing elasticity: overpricing > 1.15 cuts volume unless holding benchmark crown
    const priceDemandMult =
      sku.msrpMultiplier > 1.15 && !benchmarkCrown
        ? sku.msrpMultiplier * 0.84
        : sku.msrpMultiplier;

    // HBM supply bottleneck penalty if designing HBM GPU while HBM stacks are critically low
    const hbmFactor = mem.hbmRequired && !hbmAvailable ? 0.65 : 1.0;

    // Small RMA recall drag if warranty buffer is underfunded (<4%)
    const rmaFactor = sku.rmaBufferPct < 4 ? 0.91 : 1.0 - sku.rmaBufferPct * 0.006;

    const isAi =
      sku.architecture.computeClass === 'datacenter_gpu' ||
      sku.architecture.computeClass === 'ai_tensor_asic' ||
      sku.architecture.computeClass === 'photonic_optical_switch' ||
      sku.architecture.computeClass === 'cryo_quantum_core' ||
      sku.architecture.computeClass === 'lunar_vacuum_tile';

    // Thermal throttling & driver readiness directly shape real-world revenue!
    const throttlePenalty = sku.pressReview
      ? Math.max(0.65, 1 - sku.pressReview.thermalThrottlePct * 0.008)
      : 1.0;
    const driverFactor = sku.pressReview
      ? Math.max(0.75, 0.65 + (sku.pressReview.driverReadinessPct / 100) * 0.4)
      : 1.0;

    const revM = Number(
      (
        (shippedUnits / Math.max(1, activeSkus.length)) *
        spec.marginMultiplier *
        blendedBinValue *
        phaseMult *
        priceDemandMult *
        hbmFactor *
        rmaFactor *
        throttlePenalty *
        driverFactor *
        cannibalizationFactor *
        (isAi ? gpuRevenueMult : 1.0) *
        (benchmarkCrown ? 1.18 : 1.0) *
        (1 + nodeRank * 0.22) *
        0.55
      ).toFixed(1),
    );

    bonusRevenueM += revM;

    return {
      ...sku,
      launchHype: Math.max(10, Math.min(100, Math.round(92 - age * 7 + mem.hypeBonus * 0.5))),
      benchmarkCrown,
      marketPhase,
      binSplit,
      quarterlyRevenueM: revM,
    };
  });

  return {
    updatedSkus,
    bonusRevenueM: Number(bonusRevenueM.toFixed(1)),
    benchmarkShareBonus: Number(Math.min(0.9, benchmarkShareBonus).toFixed(2)),
  };
}

export function launchNewSku(
  state: GameState,
  opts: {
    computeClass: ComputeClassId;
    codename?: string;
    dieAreaMm2?: number;
    tdpWatts?: number;
    clockBoostPct?: number;
    layout?: PackagingLayout;
    memoryTier?: MemoryTier;
    msrpMultiplier?: number;
    allocation?: AllocationTarget;
  },
): { state: GameState; ok: boolean; message: string; pressReview?: PressReviewCard } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
  const activeCount = state.skus.filter((s) => s.active).length;
  if (activeCount >= 6) {
    return {
      state,
      ok: false,
      message: 'Active silicon lineup full (max 6 active SKUs). Retire an older SKU first!',
    };
  }
  const spec = COMPUTE_CLASSES[opts.computeClass];
  if (spec.requiresDefenseTier && state.defenseTier < spec.requiresDefenseTier) {
    return {
      state,
      ok: false,
      message: `Requires Trusted Foundry Tier ${spec.requiresDefenseTier} clearance.`,
    };
  }
  if (spec.requiresSpaceTech && !state.unlockedTechs.includes('space_leo_sat')) {
    return { state, ok: false, message: 'Research LEO Satellite Silicon first.' };
  }
  if (spec.requiresTechId && !state.unlockedTechs.includes(spec.requiresTechId)) {
    const reqName = TECH_BY_ID[spec.requiresTechId]?.name ?? spec.requiresTechId;
    return { state, ok: false, message: `Research ${reqName} in the Frontier Horizons branch first.` };
  }

  // Snappy Hardware-Tycoon-inspired cadence ($18M tape-out; $8M under Lean Bootstrapper mutator)
  const mutMod = getMutatorModifiers(state.activeMutators);
  const tapeOutCostM = mutMod.skuTapeOutCostM;
  if (state.cashM < tapeOutCostM) {
    return { state, ok: false, message: `Need $${tapeOutCostM}M for mask tape-out.` };
  }

  const num = state.skus.length + 1;
  const codename =
    opts.codename?.trim() || `${spec.defaultCodenamePrefix} ${state.activeNode.replace('.', '')}0${num}`;
  const dieAreaMm2 = opts.dieAreaMm2 ?? spec.baseDieAreaMm2;
  const tdpWatts = opts.tdpWatts ?? spec.defaultTdpWatts;
  const layout = opts.layout ?? spec.defaultLayout;
  const memoryTier = opts.memoryTier ?? spec.defaultMemory;
  const binSplit = computeDieBinning(
    state.yieldBreakdown.effectiveDefectDensity,
    dieAreaMm2,
    layout,
  );

  const pressReview = evaluateSkuBottleneckAndPress({
    computeClass: opts.computeClass,
    nodeTier: state.activeNode,
    tdpWatts,
    clockBoostPct: opts.clockBoostPct ?? 0,
    layout,
    memoryTier,
    msrpMultiplier: opts.msrpMultiplier ?? 1.0,
    flagshipPct: binSplit.flagshipPct,
    hasCryoCoolingTech: state.unlockedTechs.includes('cryo_cooling'),
    hasThermalScientist: state.scientists.some(
      (s) => s.recruited && s.specialty === 'Thermal/Microfluidics Engineer',
    ),
    hasCompilerScientist: state.scientists.some(
      (s) => s.recruited && s.specialty === 'AI/Tensor Compiler Lead',
    ),
    unlockedTechCount: state.unlockedTechs.length,
  });

  const newSku: ProductSku = {
    id: `sku_${state.quarter}_${num}`,
    architecture: {
      id: `arch_${state.quarter}_${num}`,
      codename,
      computeClass: opts.computeClass,
      nodeTier: state.activeNode,
      dieAreaMm2,
      layout,
      memoryTier,
      tdpWatts,
      clockGhz: Number((spec.defaultClockGhz * (1 + (opts.clockBoostPct ?? 0) / 100)).toFixed(2)),
      coreCount: spec.defaultCoreCount,
      launchedQuarter: state.quarter,
    },
    msrpMultiplier: opts.msrpMultiplier ?? 1.0,
    allocation: opts.allocation ?? (opts.computeClass === 'defense_rad_hard' ? 'defense' : opts.computeClass === 'orbital_space_node' ? 'space' : 'cloud'),
    rmaBufferPct: 5,
    launchHype: Math.min(
      100,
      Math.round(62 + pressReview.overallScore * 3.8 + mutMod.skuHypeBonus),
    ),
    benchmarkCrown:
      NODE_ORDER.indexOf(state.activeNode) >= 3 &&
      binSplit.flagshipPct >= 42 &&
      pressReview.thermalThrottlePct < 12,
    marketPhase: 'launch_hype',
    binSplit,
    pressReview,
    quarterlyRevenueM: Number((10 + pressReview.overallScore * 1.4).toFixed(1)),
    active: true,
  };

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(spec.fabipediaId);
  fabSet.add('m4_gpu_binning');
  fabSet.add('m4_sku_lifecycle');
  fabSet.add('m7_thermal_throttling');
  fabSet.add('m7_driver_ecosystem');

  const nextStreaks = recordSkuTapeOutStreak(
    state.streaks ?? createInitialStreakState(),
    pressReview,
  );

  const draftAfterLaunch: GameState = {
    ...state,
    cashM: Number((state.cashM - tapeOutCostM).toFixed(1)),
    skus: [newSku, ...state.skus],
    streaks: nextStreaks,
    unlockedFabipedia: Array.from(fabSet),
    visualCues: [
      {
        id: `cue_sku_${newSku.id}`,
        x: 2,
        y: 2,
        text: `${codename} ${pressReview.overallScore}/10!`,
        tone: pressReview.overallScore >= 7.5 ? 'positive' : 'warning',
        quarter: state.quarter,
      },
    ],
  };

  const contractRes = evaluateSideContracts(draftAfterLaunch, { newlyLaunchedSku: newSku });
  const hasContractWin = contractRes.completedNow.length > 0;
  const nextCueSeq = (state.rewardCueSeq ?? 0) + (hasContractWin ? 1 : 0);
  const updatedSkusWithHype =
    contractRes.pressHypeBonus > 0
      ? draftAfterLaunch.skus.map((s, idx) =>
          idx === 0
            ? { ...s, launchHype: Math.min(100, s.launchHype + contractRes.pressHypeBonus) }
            : s,
        )
      : draftAfterLaunch.skus;

  return {
    ok: true,
    pressReview,
    message: `${codename} reviewed ${pressReview.overallScore}/10 by ${pressReview.outletName} — ${pressReview.bottleneckVerdict}`,
    state: {
      ...draftAfterLaunch,
      cashM: Number((draftAfterLaunch.cashM + contractRes.cashDeltaM).toFixed(1)),
      rdPoints: Number((draftAfterLaunch.rdPoints + contractRes.rdDelta).toFixed(1)),
      marketShare: Number(
        Math.max(1, Math.min(95, draftAfterLaunch.marketShare + contractRes.marketShareDelta)).toFixed(1),
      ),
      skus: updatedSkusWithHype,
      sideContracts: contractRes.nextContracts,
      contractsCompleted:
        (draftAfterLaunch.contractsCompleted ?? 0) + contractRes.completedNow.length,
      rewardCueSeq: nextCueSeq,
      lastRewardCue: hasContractWin
        ? {
            kind: 'contract_complete',
            quarter: state.quarter,
            seq: nextCueSeq,
            label: contractRes.completedNow[0]!.title,
          }
        : draftAfterLaunch.lastRewardCue,
    },
  };
}

export function updateSkuSettings(
  state: GameState,
  skuId: string,
  patch: {
    codename?: string;
    msrpMultiplier?: number;
    allocation?: AllocationTarget;
    active?: boolean;
  },
): GameState {
  return {
    ...state,
    skus: state.skus.map((s) => {
      if (s.id !== skuId) return s;
      return {
        ...s,
        msrpMultiplier: patch.msrpMultiplier ?? s.msrpMultiplier,
        allocation: patch.allocation ?? s.allocation,
        active: patch.active ?? s.active,
        architecture: patch.codename
          ? { ...s.architecture, codename: patch.codename.slice(0, 28) }
          : s.architecture,
      };
    }),
  };
}
