import {
  COMPUTE_CLASSES,
  type ComputeClassId,
  type MemoryTier,
  type PackagingLayout,
  type SiliconArchitecture,
  getEffectiveDieAreaCm2,
  getMemoryCostAndPerfBonus,
} from './hardware';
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
  quarterlyRevenueM: number;
  active: boolean;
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
      sku.architecture.computeClass === 'ai_tensor_asic';

    const revM = Number(
      (
        (shippedUnits / Math.max(1, activeSkus.length)) *
        spec.marginMultiplier *
        blendedBinValue *
        phaseMult *
        priceDemandMult *
        hbmFactor *
        rmaFactor *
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
    benchmarkShareBonus,
  };
}

export function launchNewSku(
  state: GameState,
  opts: {
    computeClass: ComputeClassId;
    codename?: string;
    dieAreaMm2?: number;
    layout?: PackagingLayout;
    memoryTier?: MemoryTier;
    msrpMultiplier?: number;
    allocation?: AllocationTarget;
  },
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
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

  const tapeOutCostM = 24;
  if (state.cashM < tapeOutCostM) {
    return { state, ok: false, message: `Need $${tapeOutCostM}M for mask tape-out.` };
  }

  const num = state.skus.length + 1;
  const codename =
    opts.codename?.trim() || `${spec.defaultCodenamePrefix} ${state.activeNode.replace('.', '')}0${num}`;
  const dieAreaMm2 = opts.dieAreaMm2 ?? spec.baseDieAreaMm2;
  const layout = opts.layout ?? spec.defaultLayout;
  const memoryTier = opts.memoryTier ?? spec.defaultMemory;
  const binSplit = computeDieBinning(
    state.yieldBreakdown.effectiveDefectDensity,
    dieAreaMm2,
    layout,
  );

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
      tdpWatts: spec.defaultTdpWatts,
      launchedQuarter: state.quarter,
    },
    msrpMultiplier: opts.msrpMultiplier ?? 1.0,
    allocation: opts.allocation ?? (opts.computeClass === 'defense_rad_hard' ? 'defense' : opts.computeClass === 'orbital_space_node' ? 'space' : 'cloud'),
    rmaBufferPct: 5,
    launchHype: 92,
    benchmarkCrown: NODE_ORDER.indexOf(state.activeNode) >= 3 && binSplit.flagshipPct >= 42,
    marketPhase: 'launch_hype',
    binSplit,
    quarterlyRevenueM: 12,
    active: true,
  };

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(spec.fabipediaId);
  fabSet.add('m4_gpu_binning');
  fabSet.add('m4_sku_lifecycle');

  return {
    ok: true,
    message: `Taped out ${codename} (${spec.nickname}) — Flagship Bin ${binSplit.flagshipPct}%, Harvested ${100 - binSplit.scrapPct}%!`,
    state: {
      ...state,
      cashM: Number((state.cashM - tapeOutCostM).toFixed(1)),
      skus: [newSku, ...state.skus],
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_sku_${newSku.id}`,
          x: 2,
          y: 2,
          text: `${codename} Tape-Out!`,
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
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
