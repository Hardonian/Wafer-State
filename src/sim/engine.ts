import { type CampaignOrScenarioId, SCENARIO_BY_ID } from '../data/campaigns';
import { evaluateAchievements } from './achievements';
import { DIFFICULTIES, VICTORY_TARGET } from './balance';
import { BUILDINGS, getLevelScale, getUpgradeCostM } from './buildings';
import {
  CHALLENGE_MODES,
  type ChallengeModeId,
  formatShareableSeed,
  getDailyChallengeSpec,
} from './challenges';
import { createFrontierCharacters, createInitialCharacters, stepCharactersQuarter } from './characters';
import { captureChronicleSnapshot, computePlayerValuationM } from './chronicle';
import {
  acceptSideContract,
  applyContractEvalResult,
  declineSideContract,
  evaluateSideContracts,
  generateEraSideContracts,
  getContractEra,
} from './contracts';
import {
  createFrontierCorps,
  createInitialCorps,
  getOwnedCorpBonuses,
  stepCorporationsQuarter,
} from './corps';
import { getDailySeedChallenge } from './dailySeed';
import { DEFENSE_TIERS } from './defense_space';
import {
  EVENT_BY_ID,
  GAME_EVENTS,
  getConditionalEventChoice,
  getCrisisCounterHint,
} from './events';
import { DEFAULT_ENABLED_EXPANSIONS, isExpansionEnabled } from './expansions';
import {
  type DiegeticRewardCue,
  computePlayerValuationRank,
  computePortfolioPressStats,
  computeStreakMultiplier,
  createInitialStreakState,
  getCleanBatchBonusCashM,
  getCleanBatchDefectMultiplier,
  getCleanBatchYieldBonusPct,
  getStreakHarmonicStep,
  stepStreaksQuarter,
} from './gamification';
import {
  SHARED_KERNEL_BUFFER,
  evaluatePackedCampusKernel,
  healthCodeToLabel,
  packGridIntoBuffer,
  stampKernelTileHealth,
} from './kernel';
import { TRANSIT_LANES, createInitialLogistics, stepLogisticsQuarter } from './logistics';
import {
  createInitialMacroEconomy,
  getMacroModifiers,
  stepMacroEconomyQuarter,
} from './macro';
import type { CustomModPack } from './mods';
import {
  type MutatorId,
  areMutatorsLeaderboardEligible,
  evaluateNemesisSnapshot,
  getMutatorModifiers,
} from './mutators';
import { nextRngStep, normalizeSeed } from './prng';
import { REGIONS } from './regions';
import { stepRivalAIQuarter } from './rivalAI';
import { evaluateScenarioProgress } from './scenarios';
import {
  createFrontierScientists,
  createInitialScientists,
  getScientistAggregates,
  stepScientistsQuarter,
} from './scientists';
import {
  type SkuPortfolioContext,
  computeDieBinning,
  createStarterSkus,
  evaluateSkuPortfolio,
} from './skus';
import { STORY_BEAT_BY_ID, type StoryBeat, findTriggeredStoryBeat } from './storyBeats';
import {
  createInitialSupplyChain,
  evaluateSupplyChainModifiers,
  stepSupplyChainQuarter,
} from './supplyChain';
import { TECH_BY_ID, TECH_TREE, canResearchTech } from './techTree';
import type {
  ActiveEffect,
  BuildingInstance,
  BuildingType,
  DifficultyId,
  EventChoice,
  GameEvent,
  GameState,
  GridTile,
  NodeTier,
  RegionId,
  ResourceSnapshot,
  VisualCue,
  YieldBreakdown,
} from './types';
import { CAMPAIGN_QUARTERS, GRID_COLS, GRID_ROWS } from './types';
import { NODE_ORDER, PROCESS_NODES, computeYieldBreakdown } from './yieldPhysics';

const BASE_GRID_POWER_MW = 26;
const BASE_UPW_ML = 9;
const BASE_COOLING_CAP = 14;
const BASE_CLEANROOM_SCORE = 18;
const BASE_PACKAGING_CAP = 6;

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function addUnique(list: string[], ids: string[]): { next: string[]; added: string[] } {
  const set = new Set(list);
  const added: string[] = [];
  for (const id of ids) {
    if (id && !set.has(id)) {
      set.add(id);
      added.push(id);
    }
  }
  return { next: Array.from(set), added };
}

function getTechAggregate(unlockedTechs: readonly string[]) {
  let defectMultiplier = 1;
  let powerSupplyMultiplier = 1;
  let upwEfficiencyMultiplier = 1;
  let coolingMultiplier = 1;
  let packagingMultiplier = 1;
  let cleanroomBonus = 0;
  let talentBonus = 0;
  let rdMultiplier = 1;
  let tensionPerQuarterDelta = 0;
  let buildCostMultiplier = 1;
  let marketShareCapBonus = 0;
  let supplyEventMitigation = 0;
  let maturityRateBonus = 0;

  for (const id of unlockedTechs) {
    const t = TECH_BY_ID[id];
    if (!t) continue;
    const e = t.effects;
    if (e.defectMultiplier) defectMultiplier *= e.defectMultiplier;
    if (e.powerSupplyMultiplier) powerSupplyMultiplier *= e.powerSupplyMultiplier;
    if (e.upwEfficiencyMultiplier) upwEfficiencyMultiplier *= e.upwEfficiencyMultiplier;
    if (e.coolingMultiplier) coolingMultiplier *= e.coolingMultiplier;
    if (e.packagingMultiplier) packagingMultiplier *= e.packagingMultiplier;
    if (e.cleanroomBonus) cleanroomBonus += e.cleanroomBonus;
    if (e.talentBonus) talentBonus += e.talentBonus;
    if (e.rdMultiplier) rdMultiplier *= e.rdMultiplier;
    if (e.tensionPerQuarterDelta) tensionPerQuarterDelta += e.tensionPerQuarterDelta;
    if (e.buildCostMultiplier) buildCostMultiplier *= e.buildCostMultiplier;
    if (e.marketShareCapBonus) marketShareCapBonus += e.marketShareCapBonus;
    if (e.supplyEventMitigation) supplyEventMitigation = Math.min(0.65, supplyEventMitigation + e.supplyEventMitigation);
    if (e.maturityRateBonus) maturityRateBonus += e.maturityRateBonus;
  }

  return {
    defectMultiplier,
    powerSupplyMultiplier,
    upwEfficiencyMultiplier,
    coolingMultiplier,
    packagingMultiplier,
    cleanroomBonus,
    talentBonus,
    rdMultiplier,
    tensionPerQuarterDelta,
    buildCostMultiplier,
    marketShareCapBonus,
    supplyEventMitigation,
    maturityRateBonus,
  };
}

function getActiveEffectsAggregate(effects: readonly ActiveEffect[]) {
  let cashPerQuarterM = 0;
  let rdMultiplier = 1;
  let powerSupplyMultiplier = 1;
  let upwSupplyMultiplier = 1;
  let coolingMultiplier = 1;
  let defectMultiplier = 1;
  let tensionPerQuarter = 0;
  let buildCostMultiplier = 1;
  let revenueMultiplier = 1;

  for (const eff of effects) {
    if (eff.delayQuarters > 0 || eff.remainingQuarters <= 0) continue;
    const m = eff.modifiers;
    if (m.cashPerQuarterM) cashPerQuarterM += m.cashPerQuarterM;
    if (m.rdMultiplier) rdMultiplier *= m.rdMultiplier;
    if (m.powerSupplyMultiplier) powerSupplyMultiplier *= m.powerSupplyMultiplier;
    if (m.upwSupplyMultiplier) upwSupplyMultiplier *= m.upwSupplyMultiplier;
    if (m.coolingMultiplier) coolingMultiplier *= m.coolingMultiplier;
    if (m.defectMultiplier) defectMultiplier *= m.defectMultiplier;
    if (m.tensionPerQuarter) tensionPerQuarter += m.tensionPerQuarter;
    if (m.buildCostMultiplier) buildCostMultiplier *= m.buildCostMultiplier;
    if (m.revenueMultiplier) revenueMultiplier *= m.revenueMultiplier;
  }

  return {
    cashPerQuarterM,
    rdMultiplier,
    powerSupplyMultiplier,
    upwSupplyMultiplier,
    coolingMultiplier,
    defectMultiplier,
    tensionPerQuarter,
    buildCostMultiplier,
    revenueMultiplier,
  };
}

export function getEffectiveBuildCostM(state: GameState, type: BuildingType): number {
  const region = REGIONS[state.regionId];
  const techAgg = getTechAggregate(state.unlockedTechs);
  const effAgg = getActiveEffectsAggregate(state.activeEffects);
  const macroMult = state.macro ? getMacroModifiers(state.macro).buildCostMultiplier : 1;
  const mult =
    region.modifiers.buildCostMultiplier *
    techAgg.buildCostMultiplier *
    effAgg.buildCostMultiplier *
    macroMult;
  return Math.max(8, Math.round(BUILDINGS[type].costM * mult));
}

export function getEffectiveUpgradeCostM(state: GameState, building: BuildingInstance): number {
  const region = REGIONS[state.regionId];
  const techAgg = getTechAggregate(state.unlockedTechs);
  const effAgg = getActiveEffectsAggregate(state.activeEffects);
  const mult = region.modifiers.buildCostMultiplier * techAgg.buildCostMultiplier * effAgg.buildCostMultiplier;
  return Math.max(8, getUpgradeCostM(building.type, building.level, mult));
}

function getNeighbors(grid: GridTile[][], x: number, y: number): BuildingInstance[] {
  const result: BuildingInstance[] = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dx, dy] of dirs) {
    const nx = x + (dx ?? 0);
    const ny = y + (dy ?? 0);
    const nb = grid[ny]?.[nx]?.building;
    if (nb) result.push(nb);
  }
  return result;
}

export function evaluateCampus(state: GameState): {
  resources: ResourceSnapshot;
  yieldBreakdown: YieldBreakdown;
  updatedGrid: GridTile[][];
} {
  const region = REGIONS[state.regionId];
  const diff = DIFFICULTIES[state.difficulty];
  const node = PROCESS_NODES[state.activeNode];
  const tech = getTechAggregate(state.unlockedTechs);
  const eff = getActiveEffectsAggregate(state.activeEffects);
  const corpBonus = getOwnedCorpBonuses(state.corps ?? []);
  const sciBonus = getScientistAggregates(state.scientists ?? []);
  const supplyMod = evaluateSupplyChainModifiers(state.supplyChain ?? []);
  const defSpec = DEFENSE_TIERS[state.defenseTier ?? 0];
  const laneSpec = TRANSIT_LANES[state.logistics?.activeLane ?? 'secure_rail'];
  const mutMod = getMutatorModifiers(state.activeMutators);
  const streakDefectMult = getCleanBatchDefectMultiplier(state.streaks?.cleanBatch ?? 0);
  const esdDefectMult =
    (state.logistics?.esdCleanroomPackagingTier ?? 1) === 3
      ? 0.92
      : (state.logistics?.esdCleanroomPackagingTier ?? 1) === 2
        ? 0.96
        : 1.0;

  const basePowerSupplyMW =
    BASE_GRID_POWER_MW *
    region.modifiers.powerMultiplier *
    tech.powerSupplyMultiplier *
    eff.powerSupplyMultiplier *
    mutMod.powerSupplyMultiplier;
  const baseUpwSupplyML =
    BASE_UPW_ML *
    region.modifiers.upwMultiplier *
    tech.upwEfficiencyMultiplier *
    eff.upwSupplyMultiplier *
    corpBonus.upwMult *
    sciBonus.upwMult;
  const baseCoolingCap =
    BASE_COOLING_CAP *
    region.modifiers.coolingMultiplier *
    tech.coolingMultiplier *
    eff.coolingMultiplier *
    sciBonus.coolingMult;
  const basePackagingCap =
    BASE_PACKAGING_CAP * tech.packagingMultiplier * corpBonus.packagingMult * sciBonus.packagingMult;
  const baseCleanroomScore = BASE_CLEANROOM_SCORE + tech.cleanroomBonus + mutMod.cleanroomBonus;
  const baseTalentSkill = region.startingTalent + tech.talentBonus;
  const baseRdPerQuarter = 3 + corpBonus.bonusRdPerQuarter + sciBonus.bonusRd;
  const safeLoanRate = clamp(state.macro?.interestRatePct ?? 4, 2.5, 12);
  const loanServiceM =
    state.bridgeLoanQuartersLeft > 0
      ? Number((15 + safeLoanRate * 1.1).toFixed(1))
      : 0;
  const baseUpkeepM =
    sciBonus.salaryM + laneSpec.costPerQuarterM * 0.5 + supplyMod.carryingAndSpotDeltaM + loanServiceM;

  // Packed contiguous typed-array kernel pass (zero per-tile array/object churn!)
  packGridIntoBuffer(state.grid, SHARED_KERNEL_BUFFER);
  const k = evaluatePackedCampusKernel(SHARED_KERNEL_BUFFER, {
    nodeOrder: node.order,
    basePowerSupplyMW,
    baseUpwSupplyML,
    baseCoolingCap,
    baseCleanroomScore,
    basePackagingCap,
    baseTalentSkill,
    baseRdPerQuarter,
    baseUpkeepM,
    powerSupplyMult:
      region.modifiers.powerMultiplier *
      tech.powerSupplyMultiplier *
      eff.powerSupplyMultiplier *
      mutMod.powerSupplyMultiplier,
    upwSupplyMult:
      region.modifiers.upwMultiplier *
      tech.upwEfficiencyMultiplier *
      eff.upwSupplyMultiplier *
      corpBonus.upwMult *
      sciBonus.upwMult,
    coolingSupplyMult:
      region.modifiers.coolingMultiplier *
      tech.coolingMultiplier *
      eff.coolingMultiplier *
      sciBonus.coolingMult,
    packagingSupplyMult:
      tech.packagingMultiplier * corpBonus.packagingMult * sciBonus.packagingMult,
    waferOutputMult: corpBonus.waferOutputMult,
    upkeepMult:
      region.modifiers.upkeepMultiplier * diff.upkeepMultiplier * corpBonus.upkeepMult,
  });

  const powerSupplyMW = k.powerSupplyMW;
  const powerDemandMW = k.powerDemandMW;
  const upwSupplyML = k.upwSupplyML;
  const upwDemandML = k.upwDemandML;
  const coolingCapacity = k.coolingCapacity;
  const thermalLoad = k.thermalLoad;
  const packagingCapacity = k.packagingCapacity;
  let cleanroomScore = clamp(k.cleanroomScore, 0, 120);
  const metrologyCoverage = k.metrologyCoverage;
  let talentSkill = clamp(k.talentSkill, 15, 100);
  const waferStarts = k.waferStarts;
  let rdPerQuarter = k.rdPerQuarter;
  let upkeepM = Math.max(2, k.upkeepM);
  const tensionRelief = k.tensionRelief;
  const adjacencyYieldSum = k.adjacencyYieldSum;
  const lithoCount = k.lithoCount;

  // R&D scales with region, talent, tech, difficulty, defense clearance penalty, and active effects
  const talentRdScale = 0.8 + (talentSkill / 100) * 0.45;
  rdPerQuarter = Math.max(
    2,
    Math.round(
      rdPerQuarter *
        talentRdScale *
        region.modifiers.rdMultiplier *
        tech.rdMultiplier *
        eff.rdMultiplier *
        diff.rdMultiplier *
        defSpec.commercialRdPenalty *
        mutMod.rdSpeedMultiplier,
    ),
  );

  const powerAdequacyRatio = powerDemandMW > 0 ? powerSupplyMW / powerDemandMW : 1.5;
  const upwAdequacyRatio = upwDemandML > 0 ? upwSupplyML / upwDemandML : 1.5;
  const thermalMarginRatio = thermalLoad > 0 ? coolingCapacity / thermalLoad : 1.5;

  const avgLithoAdjacency = lithoCount > 0 ? Math.min(0.24, (adjacencyYieldSum / lithoCount) * 0.7) : 0;

  const challengeSpec = CHALLENGE_MODES[state.challengeMode];
  const ironmanDefectMult = challengeSpec.restrictedRareEarths ? 1.12 : 1.0;

  const yieldBreakdown = computeYieldBreakdown({
    node: state.activeNode,
    cleanroomScore,
    thermalMarginRatio,
    upwAdequacyRatio,
    powerAdequacyRatio,
    metrologyCoverage,
    talentSkill,
    quartersOnNode: state.nodeQuartersOnCurrent,
    maturityRateMultiplier: 1 + tech.maturityRateBonus,
    regionDefectMultiplier:
      region.modifiers.defectDensityMultiplier *
      diff.defectMultiplier *
      ironmanDefectMult *
      supplyMod.purityDefectMult *
      esdDefectMult *
      mutMod.defectMultiplier *
      streakDefectMult,
    techDefectMultiplier: tech.defectMultiplier * corpBonus.defectMult * sciBonus.defectMult,
    eventDefectMultiplier: eff.defectMultiplier,
    adjacencyYieldBonus: avgLithoAdjacency,
  });

  // Production, brownout scram droop & packaging FOUP backpressure coupling
  const brownoutThroughputMult =
    powerAdequacyRatio < 1.0 ? Math.max(0.45, Math.pow(powerAdequacyRatio, 0.85)) : 1.0;
  const goodWafers = waferStarts * (yieldBreakdown.yieldPct / 100) * brownoutThroughputMult;
  const packagingDemand = goodWafers * node.packagingDemandScale;
  const packagingRatio = packagingDemand > 0 ? Math.min(1, packagingCapacity / packagingDemand) : 1;
  const shippedUnits = goodWafers * packagingRatio;

  // Saturated packaging lines queue FOUP wafer pods in nitrogen hold cabinets (+storage upkeep)
  if (packagingDemand > packagingCapacity * 1.05) {
    const foupHoldCostM = Math.min(8, (packagingDemand - packagingCapacity) * 0.14);
    upkeepM = Math.max(2, upkeepM + foupHoldCostM);
  }

  // Geopolitical tariff drag from elevated tension + permanent Ironman tariff pressure + Defense Tariff Shield
  const ironmanTariffMult = 1 - (challengeSpec.permanentTariffPenalty ?? 0);
  const rawTensionDrag =
    state.tension > 45 ? Math.max(0.55, 1 - ((state.tension - 45) / 55) * 0.42) : 1.0;
  const tensionDrag = Math.min(1.08, rawTensionDrag + defSpec.tariffShieldBonus) * ironmanTariffMult;

  const macroMod = state.macro
    ? getMacroModifiers(state.macro)
    : { demandMultiplier: 1, gpuMsrpMultiplier: 1, tensionBias: 0, materialSpotMultiplier: 1 };

  const skuPortfolioCtx: SkuPortfolioContext = {
    hasCryoCoolingTech: state.unlockedTechs.includes('cryo_cooling'),
    hasThermalScientist: (state.scientists ?? []).some(
      (s) => s.recruited && s.specialty === 'Thermal/Microfluidics Engineer',
    ),
    hasCompilerScientist: (state.scientists ?? []).some(
      (s) => s.recruited && s.specialty === 'AI/Tensor Compiler Lead',
    ),
    unlockedTechCount: state.unlockedTechs.length,
    tension: state.tension,
    auditHeat: state.auditHeat ?? 0,
    defenseTier: state.defenseTier ?? 0,
    hasSpaceTech: state.unlockedTechs.includes('space_leo_sat'),
    nodeQuartersOnCurrent: state.nodeQuartersOnCurrent,
  };

  // SKU die-binning bonus revenue (live Bottleneck Inspector + macro GPU MSRP coupled)
  const skuEval = evaluateSkuPortfolio(
    state.skus ?? [],
    yieldBreakdown.effectiveDefectDensity,
    shippedUnits,
    state.quarter,
    sciBonus.gpuRevenueMult * macroMod.gpuMsrpMultiplier,
    supplyMod.hbmAvailable,
    skuPortfolioCtx,
  );
  const extraSkuRevM = Math.max(0, skuEval.bonusRevenueM - 6);

  // Stamp primary active die-binning basis points (sum === 10000) into contiguous kernel buffer
  const primaryActiveSku = skuEval.updatedSkus.find((s) => s.active);
  const kernelBins = primaryActiveSku
    ? primaryActiveSku.binSplit
    : computeDieBinning(yieldBreakdown.effectiveDefectDensity, node.dieAreaCm2 * 100, 'monolithic');
  SHARED_KERNEL_BUFFER.dieBinsBps[0] = kernelBins.flagshipPct * 100;
  SHARED_KERNEL_BUFFER.dieBinsBps[1] = kernelBins.proPct * 100;
  SHARED_KERNEL_BUFFER.dieBinsBps[2] = kernelBins.mainstreamPct * 100;
  SHARED_KERNEL_BUFFER.dieBinsBps[3] = kernelBins.budgetPct * 100;
  SHARED_KERNEL_BUFFER.dieBinsBps[4] = kernelBins.scrapPct * 100;

  // Revenue calculation coupled with Overproduction MSRP softness, Macro demand wave & Rival price-war
  const priceWarMult = Math.max(0.88, 1 + (state.rivalPriceWarDelta ?? 0));
  const demandCeiling = 34 + node.order * 9;
  const effectivePaidUnits =
    shippedUnits <= demandCeiling
      ? shippedUnits
      : demandCeiling + (shippedUnits - demandCeiling) * 0.64;

  const waferRevenueM =
    effectivePaidUnits *
    node.revenuePerUnitM *
    1.52 *
    tensionDrag *
    region.modifiers.marketAccessBonus *
    diff.revenueMultiplier *
    eff.revenueMultiplier *
    corpBonus.revenueMult *
    macroMod.demandMultiplier *
    priceWarMult;

  const defenseRevM =
    (defSpec.quarterlyContractM + corpBonus.defenseCashPerQuarter) *
    mutMod.defenseContractMultiplier;
  const revenueM = Math.max(0, waferRevenueM + defenseRevM + extraSkuRevM + Math.max(0, eff.cashPerQuarterM));
  const netCashM = revenueM - upkeepM + Math.min(0, eff.cashPerQuarterM);

  // Market share equilibrium dynamics (FOUP backpressure lag slows customer delivery satisfaction)
  const foupDeliveryFactor = packagingRatio < 0.88 ? 0.93 : 1.0;
  const targetMarketShare = clamp(
    (shippedUnits * 0.92 * node.marketDemandWeight * region.modifiers.marketAccessBonus +
      tech.marketShareCapBonus +
      corpBonus.marketShareCapBonus) *
      (yieldBreakdown.yieldPct >= 65 ? 1.0 : 0.72) *
      foupDeliveryFactor *
      tensionDrag,
    2,
    88,
  );
  const marketShareDelta =
    (targetMarketShare - state.marketShare) * 0.17 +
    laneSpec.speedBonusShare * 0.3 +
    skuEval.benchmarkShareBonus;

  // Tension growth: higher market share, leading-edge nodes, anti-snowball antitrust & defense contracts
  const prominenceHeat =
    (state.marketShare > 18 ? (state.marketShare - 18) * 0.05 : 0) +
    (state.marketShare > 40 ? (state.marketShare - 40) * 0.035 : 0) +
    corpBonus.ownedFoundryCount * 0.3 +
    (node.order >= 3 ? 0.65 : 0.15);
  const tensionDelta =
    (region.modifiers.tensionGrowthPerQuarter + prominenceHeat) * diff.tensionGrowthMultiplier +
    tech.tensionPerQuarterDelta +
    eff.tensionPerQuarter +
    defSpec.tensionDriftDelta +
    macroMod.tensionBias -
    tensionRelief;

  // Stamp per-tile health in contiguous typed array & sync lightweight grid view
  stampKernelTileHealth(
    SHARED_KERNEL_BUFFER,
    powerAdequacyRatio,
    upwAdequacyRatio,
    thermalMarginRatio,
    packagingRatio,
    cleanroomScore,
    node.targetCleanroom,
  );

  const updatedGrid: GridTile[][] = new Array(GRID_ROWS);
  for (let y = 0; y < GRID_ROWS; y++) {
    const srcRow = state.grid[y]!;
    const outRow: GridTile[] = new Array(GRID_COLS);
    const rowOff = y * GRID_COLS;
    for (let x = 0; x < GRID_COLS; x++) {
      const t = srcRow[x]!;
      const idx = rowOff + x;
      if (t.building) {
        const nextHealth = healthCodeToLabel(SHARED_KERNEL_BUFFER.health[idx]!);
        const nextAdj = SHARED_KERNEL_BUFFER.adjacencyBps[idx]! / 10000;
        if (t.building.health === nextHealth && t.building.adjacencyBonus === nextAdj) {
          outRow[x] = t;
        } else {
          outRow[x] = {
            ...t,
            building: { ...t.building, health: nextHealth, adjacencyBonus: nextAdj },
          };
        }
      } else {
        outRow[x] = t;
      }
    }
    updatedGrid[y] = outRow;
  }

  return {
    resources: {
      powerSupplyMW: Number(powerSupplyMW.toFixed(1)),
      powerDemandMW: Number(powerDemandMW.toFixed(1)),
      upwSupplyML: Number(upwSupplyML.toFixed(1)),
      upwDemandML: Number(upwDemandML.toFixed(1)),
      coolingCapacity: Number(coolingCapacity.toFixed(1)),
      thermalLoad: Number(thermalLoad.toFixed(1)),
      packagingCapacity: Number(packagingCapacity.toFixed(1)),
      packagingDemand: Number(packagingDemand.toFixed(1)),
      cleanroomScore: Number(cleanroomScore.toFixed(1)),
      metrologyCoverage: Number(metrologyCoverage.toFixed(2)),
      talentSkill: Number(talentSkill.toFixed(1)),
      waferStarts: Number(waferStarts.toFixed(1)),
      goodWafers: Number(goodWafers.toFixed(1)),
      shippedUnits: Number(shippedUnits.toFixed(1)),
      rdPerQuarter,
      revenueM: Number(revenueM.toFixed(1)),
      upkeepM: Number(upkeepM.toFixed(1)),
      netCashM: Number(netCashM.toFixed(1)),
      tensionDelta: Number(tensionDelta.toFixed(2)),
      marketShareDelta: Number(marketShareDelta.toFixed(2)),
    },
    yieldBreakdown,
    updatedGrid,
  };
}

function buildStarterGrid(regionId: RegionId): { grid: GridTile[][]; nextSeq: number } {
  const grid: GridTile[][] = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    const row: GridTile[] = [];
    for (let x = 0; x < GRID_COLS; x++) {
      row.push({ x, y, padBonus: 'none', building: null });
    }
    grid.push(row);
  }

  // Helpful, visible site pad bonuses tailored to spatial strategy
  const setPad = (x: number, y: number, bonus: GridTile['padBonus']) => {
    const t = grid[y]?.[x];
    if (t) t.padBonus = bonus;
  };
  setPad(4, 2, 'clean_foundation');
  setPad(5, 2, 'geothermal_cool');
  setPad(1, 4, 'aquifer');
  setPad(6, 3, 'grid_trunk');
  if (regionId === 'northern-hydro' || regionId === 'alpine-quantum') {
    setPad(5, 3, 'aquifer');
    setPad(5, 1, 'geothermal_cool');
  } else if (regionId === 'desert-subsidy' || regionId === 'lunar-ridge') {
    setPad(2, 1, 'grid_trunk');
    setPad(6, 1, 'grid_trunk');
    if (regionId === 'lunar-ridge') setPad(3, 1, 'clean_foundation');
  } else if (regionId === 'pacific-island') {
    setPad(3, 1, 'clean_foundation');
  } else {
    setPad(4, 1, 'clean_foundation');
    setPad(6, 4, 'aquifer');
  }

  let seq = 1;
  const place = (x: number, y: number, type: BuildingType) => {
    const t = grid[y]?.[x];
    if (!t) return;
    t.building = {
      id: `b_${seq++}`,
      type,
      level: 1,
      x,
      y,
      builtQuarter: 1,
      health: 'optimal',
      adjacencyBonus: 0,
      investedCostM: BUILDINGS[type].costM,
    };
  };

  // Lively, immediately readable starter fab cluster in center-left of 8x6 campus
  place(2, 2, 'litho_bay');
  place(3, 2, 'packaging_fab');
  place(2, 3, 'upw_plant');
  place(3, 3, 'cooling_tower');
  place(1, 2, 'power_substation');
  place(4, 3, 'rd_lab');

  return { grid, nextSeq: seq };
}

export interface CreateGameOptions {
  regionId: RegionId;
  difficulty?: DifficultyId;
  seed?: number | string;
  seedCode?: string;
  endlessMode?: boolean;
  challengeMode?: ChallengeModeId;
  dailyDate?: Date;
  scenarioId?: CampaignOrScenarioId;
  modPack?: CustomModPack | null;
  enabledExpansions?: readonly string[];
  mutators?: readonly MutatorId[];
  persistentFabipedia?: readonly string[];
  persistentAchievements?: readonly string[];
}

export function createInitialState(options: CreateGameOptions): GameState {
  const challengeMode: ChallengeModeId = options.challengeMode ?? 'standard_campaign';
  const challengeSpec = CHALLENGE_MODES[challengeMode];
  const scenarioSpec = options.scenarioId ? SCENARIO_BY_ID[options.scenarioId] : undefined;
  const modScenario = options.modPack?.scenario;

  let resolvedRegionId: RegionId = modScenario?.regionId ?? scenarioSpec?.regionId ?? options.regionId;
  let resolvedDifficulty: DifficultyId = modScenario?.difficulty ?? scenarioSpec?.difficulty ?? options.difficulty ?? 'standard';
  let seedCode = formatShareableSeed(
    options.seedCode ?? modScenario?.seedCode ?? scenarioSpec?.defaultSeedCode ?? options.seed ?? 2026,
  );
  let dailyDateKey: string | undefined;
  let resolvedMutators: MutatorId[] = options.mutators ? Array.from(new Set(options.mutators)) : [];

  if (challengeMode === 'daily_challenge' && !scenarioSpec && !modScenario) {
    const daily = getDailyChallengeSpec(options.dailyDate);
    resolvedRegionId = daily.regionId;
    resolvedDifficulty = daily.difficulty;
    seedCode = daily.seedCode;
    dailyDateKey = daily.dateKey;
    if (!options.mutators) {
      resolvedMutators = getDailySeedChallenge(options.dailyDate).mutators;
    }
  }

  const mutMod = getMutatorModifiers(resolvedMutators);
  const region = REGIONS[resolvedRegionId];
  const diffCfg = DIFFICULTIES[resolvedDifficulty];
  const seed = normalizeSeed(options.seedCode ?? modScenario?.seedCode ?? scenarioSpec?.defaultSeedCode ?? options.seed ?? seedCode);
  const { grid, nextSeq } = buildStarterGrid(resolvedRegionId);

  const rawStartingCashM =
    modScenario?.startingCashM ??
    scenarioSpec?.startingOverrides.cashM ??
    Math.round(region.startingCashM * diffCfg.startingCashMultiplier);
  const startingCashM = Math.round(rawStartingCashM * mutMod.startingCashMultiplier);
  const rawStartingTension =
    modScenario?.startingTension ??
    scenarioSpec?.startingOverrides.tension ??
    challengeSpec.startingTensionOverride ??
    region.startingTension;
  const startingTension = Math.max(mutMod.tensionFloor, rawStartingTension);
  const startingNode: NodeTier =
    modScenario?.startingNode ?? scenarioSpec?.startingOverrides.activeNode ?? '28nm';
  const nodeOrd = NODE_ORDER.indexOf(startingNode);
  const preUnlockedNodeSet = new Set<NodeTier>(NODE_ORDER.slice(0, Math.max(1, nodeOrd + 1)));
  for (const tid of scenarioSpec?.startingOverrides.unlockedTechs ?? []) {
    const uNode = TECH_BY_ID[tid]?.unlocksNode;
    if (uNode) preUnlockedNodeSet.add(uNode);
  }
  const unlockedNodes: NodeTier[] = Array.from(preUnlockedNodeSet).sort(
    (a, b) => NODE_ORDER.indexOf(a) - NODE_ORDER.indexOf(b),
  );
  const quartersLimit = modScenario?.quartersLimit ?? scenarioSpec?.quartersLimit ?? CAMPAIGN_QUARTERS;

  const macro = createInitialMacroEconomy();
  if (scenarioSpec?.startingOverrides.macroPhase) {
    macro.phase = scenarioSpec.startingOverrides.macroPhase;
  }

  const enabledExpansions = options.enabledExpansions
    ? Array.from(new Set(['core_v1', ...options.enabledExpansions]))
    : [...DEFAULT_ENABLED_EXPANSIONS];
  const frontierOn = isExpansionEnabled(enabledExpansions, 'exp1_frontier_horizons');
  const isFrontierContext =
    resolvedRegionId === 'alpine-quantum' ||
    resolvedRegionId === 'lunar-ridge' ||
    scenarioSpec?.expansionId === 'exp1_frontier_horizons';
  const includeFrontierRoster = frontierOn && (isFrontierContext || Boolean(options.enabledExpansions));

  const starterFabipedia = Array.from(
    new Set([
      ...(options.persistentFabipedia ?? []),
      region.fabipediaId,
      'tech_murphy_yield',
      'm5_bullwhip_effect',
      'bldg_litho_bay',
      'bldg_packaging_fab',
      'bldg_upw_plant',
      'bldg_cooling_tower',
      'bldg_power_substation',
      'bldg_rd_lab',
      ...(scenarioSpec ? [scenarioSpec.fabipediaId] : []),
    ]),
  );

  const baseState: GameState = {
    seed,
    seedCode,
    rngState: seed,
    regionId: resolvedRegionId,
    difficulty: resolvedDifficulty,
    challengeMode,
    dailyDateKey,
    endlessMode: Boolean(options.endlessMode),
    quarter: 1,
    status: 'playing',

    cashM: startingCashM,
    lowestCashM: startingCashM,
    rdPoints: scenarioSpec?.startingOverrides.rdPoints ?? region.startingRd,
    tension: startingTension,
    marketShare: scenarioSpec?.startingOverrides.marketShare ?? region.startingMarketShare,

    activeNode: startingNode,
    unlockedNodes,
    nodeQuartersOnCurrent: 2,
    unlockedTechs: [...(scenarioSpec?.startingOverrides.unlockedTechs ?? [])],

    grid,
    nextBuildingSeq: nextSeq,

    activeEffects: [],
    pendingEvent: null,
    eventHistory: [],
    quartersSinceLastEvent: 0,

    resources: {
      powerSupplyMW: 0,
      powerDemandMW: 0,
      upwSupplyML: 0,
      upwDemandML: 0,
      coolingCapacity: 0,
      thermalLoad: 0,
      packagingCapacity: 0,
      packagingDemand: 0,
      cleanroomScore: 0,
      metrologyCoverage: 0,
      talentSkill: region.startingTalent,
      waferStarts: 0,
      goodWafers: 0,
      shippedUnits: 0,
      rdPerQuarter: 0,
      revenueM: 0,
      upkeepM: 0,
      netCashM: 0,
      tensionDelta: 0,
      marketShareDelta: 0,
    },
    yieldBreakdown: {
      yieldPct: 75,
      effectiveDefectDensity: 0.2,
      dieAreaCm2: 0.85,
      baseDefectDensity: 0.22,
      maturityBonus: 0,
      factors: [],
    },
    history: [],
    lastSummary: {
      quarter: 1,
      revenueM: 0,
      upkeepM: 0,
      netCashM: 0,
      yieldPct: 75,
      marketShare: scenarioSpec?.startingOverrides.marketShare ?? region.startingMarketShare,
      tension: startingTension,
      rdEarned: 0,
      headline: options.modPack
        ? `Custom Mod "${options.modPack.name}" launched in ${region.name}!`
        : scenarioSpec
          ? `${scenarioSpec.title} commissioned in ${region.name}!`
          : challengeMode === 'ironman_embargo'
            ? `Ironman Embargo active in ${region.name}! Tension starts at 65.`
            : challengeMode === 'daily_challenge'
              ? `Daily Fab Challenge (${seedCode}) live in ${region.name}!`
              : `Campus commissioned in ${region.name}. Ready for first wafer run!`,
      newlyUnlockedFabipedia: [],
    },
    visualCues: [],

    unlockedFabipedia: starterFabipedia,
    recentFabipediaUnlocks: [],
    unlockedAchievements: Array.from(new Set(options.persistentAchievements ?? [])),
    recentAchievements: [],

    totalRevenueM: 0,
    peakYieldPct: 0,
    peakMarketShare: scenarioSpec?.startingOverrides.marketShare ?? region.startingMarketShare,
    buildingsConstructed: 0,

    // Milestone 3: Corps, Espionage, M&A, Defense & Space
    corps: includeFrontierRoster
      ? [...createInitialCorps(), ...createFrontierCorps()]
      : createInitialCorps(),
    corpDeals: [],
    incomingTakeoverBid: null,
    suspicion: 0,
    honeytrapQuarters: 0,
    opsExecuted: 0,
    defenseTier: scenarioSpec?.startingOverrides.defenseTier ?? 0,
    orbitalLaunches: 0,
    orbitalCoreLaunches: 0,
    launchWindowCountdown: 0,
    activeWeather: 'clear',

    // Milestone 4: People, Scientists, SKUs, Supply Chain, Logistics & Backroom
    characters: includeFrontierRoster
      ? [...createInitialCharacters(), ...createFrontierCharacters()]
      : createInitialCharacters(),
    scientists: includeFrontierRoster
      ? [...createInitialScientists(), ...createFrontierScientists()]
      : createInitialScientists(),
    skus: createStarterSkus(0.22),
    supplyChain: createInitialSupplyChain(),
    supplyBottlenecks: [],
    logistics: createInitialLogistics(),
    auditHeat: scenarioSpec?.startingOverrides.auditHeat ?? 0,
    nonPoachQuarters: 0,

    // Milestone 5: Macro Economy, Autonomous Rival AI, Scenarios, Chronicle & Mods
    macro,
    worldWire: [],
    rivalPriceWarDelta: 0,
    scenarioId: options.scenarioId,
    quartersLimit,
    chronicle: [],
    activeModPack: options.modPack ?? null,

    // Milestone 7: REA Crisis Radar, Bridge Credit & Kernel Perf Telemetry
    upcomingCrisis: null,
    bridgeLoanTaken: false,
    bridgeLoanQuartersLeft: 0,
    lastTickMs: 0,

    // Milestone 9: Expansion Packs & Branching Narrative Story Beats
    enabledExpansions,
    storyFlags: [],
    seenStoryBeatIds: [],
    pendingStoryBeatId: null,

    // Milestone 9 Gamification: Streaks, Tally, Contracts, Mutators & Nemesis
    streaks: createInitialStreakState(),
    lastQuarterTally: null,
    lastRewardCue: null,
    rewardCueSeq: 0,
    sideContracts: [],
    contractsCompleted: 0,
    lastContractEraOffered: 1,
    activeMutators: resolvedMutators,
    nemesis: null,
    leaderboardDisqualified:
      resolvedDifficulty === 'cozy' ||
      Boolean(options.modPack) ||
      !areMutatorsLeaderboardEligible(resolvedMutators),
  };

  const evaluated = evaluateCampus(baseState);
  baseState.grid = evaluated.updatedGrid;
  baseState.resources = evaluated.resources;
  baseState.yieldBreakdown = evaluated.yieldBreakdown;
  baseState.peakYieldPct = evaluated.yieldBreakdown.yieldPct;
  baseState.sideContracts = generateEraSideContracts(baseState, 1, mutMod.grantCashMultiplier);
  baseState.nemesis = evaluateNemesisSnapshot({
    quarter: 1,
    playerMarketShare: baseState.marketShare,
    playerNode: baseState.activeNode,
    playerValuationM: computePlayerValuationM(baseState),
    skus: baseState.skus,
    corps: baseState.corps,
    prevNemesis: null,
  });
  baseState.history = [
    {
      quarter: 1,
      cashM: baseState.cashM,
      yieldPct: evaluated.yieldBreakdown.yieldPct,
      tension: baseState.tension,
      marketShare: baseState.marketShare,
      rdPoints: baseState.rdPoints,
      activeNode: baseState.activeNode,
    },
  ];
  baseState.chronicle = [captureChronicleSnapshot(baseState, 'Campus Commissioned')];

  return baseState;
}

export function placeBuilding(
  state: GameState,
  x: number,
  y: number,
  type: BuildingType,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!Object.prototype.hasOwnProperty.call(BUILDINGS, type)) {
    return { state, ok: false, error: 'Unknown building type.' };
  }
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= GRID_COLS || y < 0 || y >= GRID_ROWS) {
    return { state, ok: false, error: 'Tile out of bounds.' };
  }
  const tile = state.grid[y]?.[x];
  if (!tile || tile.building) {
    return { state, ok: false, error: 'Tile is already occupied.' };
  }

  const cost = getEffectiveBuildCostM(state, type);
  if (state.cashM < cost) {
    return { state, ok: false, error: `Need $${cost}M (have $${Math.round(state.cashM)}M).` };
  }

  const def = BUILDINGS[type];
  const nextGrid = state.grid.map((row, ry) =>
    row.map((t, rx) =>
      rx === x && ry === y
        ? {
            ...t,
            building: {
              id: `b_${state.nextBuildingSeq}`,
              type,
              level: 1 as const,
              x,
              y,
              builtQuarter: state.quarter,
              health: 'optimal' as const,
              adjacencyBonus: 0,
              investedCostM: cost,
            },
          }
        : t,
    ),
  );

  const fabUnlock = addUnique(state.unlockedFabipedia, [def.fabipediaId]);

  const draft: GameState = {
    ...state,
    cashM: Number((state.cashM - cost).toFixed(1)),
    grid: nextGrid,
    nextBuildingSeq: state.nextBuildingSeq + 1,
    buildingsConstructed: state.buildingsConstructed + 1,
    unlockedFabipedia: fabUnlock.next,
    recentFabipediaUnlocks: fabUnlock.added,
    visualCues: [
      {
        id: `cue_build_${state.quarter}_${x}_${y}_${state.nextBuildingSeq}`,
        x,
        y,
        text: `${def.nickname} (-$${cost}M)`,
        tone: 'info',
        quarter: state.quarter,
      },
    ],
  };

  const evaluated = evaluateCampus(draft);
  const postBuildDraft: GameState = {
    ...draft,
    lowestCashM: Math.min(state.lowestCashM, draft.cashM),
    grid: evaluated.updatedGrid,
    resources: evaluated.resources,
    yieldBreakdown: evaluated.yieldBreakdown,
  };
  const cEval = evaluateSideContracts(postBuildDraft);
  const mutMod = getMutatorModifiers(state.activeMutators);
  const nextState = applyContractEvalResult(postBuildDraft, cEval, mutMod.tensionFloor);
  const newAch = evaluateAchievements(nextState, nextState.unlockedAchievements);
  return {
    ok: true,
    state: {
      ...nextState,
      unlockedAchievements: [...nextState.unlockedAchievements, ...newAch],
      recentAchievements: newAch,
    },
  };
}

export function upgradeBuilding(
  state: GameState,
  x: number,
  y: number,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= GRID_COLS || y < 0 || y >= GRID_ROWS) {
    return { state, ok: false, error: 'Tile out of bounds.' };
  }
  const tile = state.grid[y]?.[x];
  if (!tile || !tile.building) return { state, ok: false, error: 'No building on tile.' };
  if (tile.building.level >= 3) return { state, ok: false, error: 'Already at max Tier 3.' };

  const cost = getEffectiveUpgradeCostM(state, tile.building);
  if (state.cashM < cost) {
    return { state, ok: false, error: `Need $${cost}M to upgrade.` };
  }

  const nextLevel = (tile.building.level + 1) as 2 | 3;
  const fallbackInvested =
    BUILDINGS[tile.building.type].costM * (tile.building.level === 1 ? 1 : 1.85);
  const nextInvested = (tile.building.investedCostM ?? fallbackInvested) + cost;
  const nextGrid = state.grid.map((row, ry) =>
    row.map((t, rx) =>
      rx === x && ry === y && t.building
        ? { ...t, building: { ...t.building, level: nextLevel, investedCostM: nextInvested } }
        : t,
    ),
  );

  const draft: GameState = {
    ...state,
    cashM: Number((state.cashM - cost).toFixed(1)),
    grid: nextGrid,
    visualCues: [
      {
        id: `cue_upg_${state.quarter}_${x}_${y}_${nextLevel}`,
        x,
        y,
        text: `Tier ${nextLevel} Upgrade!`,
        tone: 'positive',
        quarter: state.quarter,
      },
    ],
  };

  const evaluated = evaluateCampus(draft);
  const upgraded: GameState = {
    ...draft,
    lowestCashM: Math.min(state.lowestCashM, draft.cashM),
    grid: evaluated.updatedGrid,
    resources: evaluated.resources,
    yieldBreakdown: evaluated.yieldBreakdown,
  };
  const newAch = evaluateAchievements(upgraded, upgraded.unlockedAchievements);
  return {
    ok: true,
    state: {
      ...upgraded,
      unlockedAchievements: [...upgraded.unlockedAchievements, ...newAch],
      recentAchievements: newAch,
    },
  };
}

export function getBuildingDemolishRefundM(state: GameState, b: BuildingInstance): number {
  const fallbackInvested =
    BUILDINGS[b.type].costM * (b.level === 1 ? 1 : b.level === 2 ? 1.85 : 3.1);
  const actualInvested = b.investedCostM ?? fallbackInvested;
  // Conservation cap: salvage refund can NEVER exceed 50% of actual CapEx paid for this tile
  const maxInvestedRefund = Math.floor(actualInvested * 0.5);
  const marketRefund = Math.round(getEffectiveBuildCostM(state, b.type) * 0.5 * b.level);
  return Math.max(4, Math.min(maxInvestedRefund, marketRefund));
}

export function demolishBuilding(
  state: GameState,
  x: number,
  y: number,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= GRID_COLS || y < 0 || y >= GRID_ROWS) {
    return { state, ok: false, error: 'Tile out of bounds.' };
  }
  const tile = state.grid[y]?.[x];
  if (!tile || !tile.building) return { state, ok: false, error: 'No building to demolish.' };

  const refund = getBuildingDemolishRefundM(state, tile.building);
  const nextGrid = state.grid.map((row, ry) =>
    row.map((t, rx) => (rx === x && ry === y ? { ...t, building: null } : t)),
  );

  const draft: GameState = {
    ...state,
    cashM: Number((state.cashM + refund).toFixed(1)),
    grid: nextGrid,
    visualCues: [
      {
        id: `cue_dem_${state.quarter}_${x}_${y}`,
        x,
        y,
        text: `+$${refund}M Salvage`,
        tone: 'warning',
        quarter: state.quarter,
      },
    ],
  };

  const evaluated = evaluateCampus(draft);
  return {
    ok: true,
    state: {
      ...draft,
      grid: evaluated.updatedGrid,
      resources: evaluated.resources,
      yieldBreakdown: evaluated.yieldBreakdown,
    },
  };
}

export function selectActiveNode(
  state: GameState,
  node: NodeTier,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!state.unlockedNodes.includes(node)) {
    return { state, ok: false, error: `${node} is not unlocked yet.` };
  }
  if (state.activeNode === node) return { state, ok: true };

  const draft: GameState = {
    ...state,
    activeNode: node,
    nodeQuartersOnCurrent: 0,
  };
  const evaluated = evaluateCampus(draft);
  return {
    ok: true,
    state: {
      ...draft,
      grid: evaluated.updatedGrid,
      resources: evaluated.resources,
      yieldBreakdown: evaluated.yieldBreakdown,
    },
  };
}

export function researchTech(
  state: GameState,
  techId: string,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  const check = canResearchTech(techId, state.unlockedTechs, state.rdPoints);
  if (!check.ok) return { state, ok: false, error: check.reason };

  const tech = TECH_BY_ID[techId];
  if (!tech) return { state, ok: false, error: 'Tech not found.' };

  const unlockedNodes =
    tech.unlocksNode && !state.unlockedNodes.includes(tech.unlocksNode)
      ? [...state.unlockedNodes, tech.unlocksNode].sort(
          (a, b) => NODE_ORDER.indexOf(a) - NODE_ORDER.indexOf(b),
        )
      : state.unlockedNodes;

  // Auto-switch to newly unlocked node if it's more advanced
  const nextActiveNode = tech.unlocksNode ?? state.activeNode;
  const switchedNode = nextActiveNode !== state.activeNode;

  const fabUnlock = addUnique(state.unlockedFabipedia, [tech.fabipediaId]);
  const mutMod = getMutatorModifiers(state.activeMutators);
  const rawGrantCash = tech.effects.instantCashM ?? 0;
  const grantCash =
    rawGrantCash > 0 ? Math.round(rawGrantCash * mutMod.grantCashMultiplier) : rawGrantCash;
  const cueSeq = (state.rewardCueSeq ?? 0) + (switchedNode ? 1 : 0);

  const draft: GameState = {
    ...state,
    rdPoints: Number((state.rdPoints - tech.costRd).toFixed(1)),
    cashM: Number((state.cashM + grantCash).toFixed(1)),
    tension: clamp(
      state.tension + (tech.effects.instantTensionDelta ?? 0),
      mutMod.tensionFloor,
      100,
    ),
    unlockedTechs: [...state.unlockedTechs, techId],
    unlockedNodes,
    activeNode: nextActiveNode,
    nodeQuartersOnCurrent: switchedNode ? 0 : state.nodeQuartersOnCurrent,
    unlockedFabipedia: fabUnlock.next,
    recentFabipediaUnlocks: fabUnlock.added,
    rewardCueSeq: cueSeq,
    lastRewardCue: switchedNode
      ? {
          kind: 'node_breakthrough',
          quarter: state.quarter,
          seq: cueSeq,
          label: `${nextActiveNode} Node Breakthrough`,
        }
      : state.lastRewardCue,
  };

  const evaluated = evaluateCampus(draft);
  const researched: GameState = {
    ...draft,
    grid: evaluated.updatedGrid,
    resources: evaluated.resources,
    yieldBreakdown: evaluated.yieldBreakdown,
  };
  const newAch = evaluateAchievements(researched, researched.unlockedAchievements);
  return {
    ok: true,
    state: {
      ...researched,
      unlockedAchievements: [...researched.unlockedAchievements, ...newAch],
      recentAchievements: newAch,
    },
  };
}

export interface EventChoiceDeltaPreview {
  choice: EventChoice;
  cashDeltaM: number;
  rdDelta: number;
  tensionDelta: number;
  marketShareDelta: number;
  auditHeatDelta: number;
  isSupplyMitigated: boolean;
  costMitigation: number;
  ministerIdUsed: string | null;
}

/**
 * Single-source-of-truth Event Choice delta calculator shared by EventModal UI chips and resolveEvent().
 * Accounts for Dual-Source supply mitigation, mutator grant multipliers, and boundary clamping.
 */
export function previewEventChoiceDeltas(
  state: GameState,
  event: GameEvent,
  choiceIndex: 0 | 1 | 2,
): EventChoiceDeltaPreview | null {
  if (choiceIndex !== 0 && choiceIndex !== 1 && choiceIndex !== 2) return null;
  const leverageChoice = choiceIndex === 2 ? getConditionalEventChoice(event, state) : null;
  if (choiceIndex === 2 && !leverageChoice) return null;
  const choice = choiceIndex === 2 ? leverageChoice! : event.choices[choiceIndex];
  if (!choice) return null;

  const techAgg = getTechAggregate(state.unlockedTechs);
  const isSupplyMitigated =
    (event.category === 'supply' || event.id === 'rare_earth_embargo') &&
    techAgg.supplyEventMitigation > 0;
  const costMitigation = isSupplyMitigated ? 1 - techAgg.supplyEventMitigation : 1;

  const rawCash = choice.immediate.cashM ?? 0;
  const mutMod = getMutatorModifiers(state.activeMutators);
  const adjCash =
    rawCash < 0
      ? Math.round(rawCash * costMitigation)
      : Math.round(rawCash * mutMod.grantCashMultiplier);

  const nextCashM = Number((state.cashM + adjCash).toFixed(1));
  const nextRd = Number((state.rdPoints + (choice.immediate.rd ?? 0)).toFixed(1));
  const nextTension = Number(
    clamp(state.tension + (choice.immediate.tension ?? 0), mutMod.tensionFloor, 100).toFixed(1),
  );
  const nextShare = Number(
    clamp(state.marketShare + (choice.immediate.marketShare ?? 0), 1, 95).toFixed(1),
  );
  const nextAudit = Number(
    clamp(state.auditHeat + (choice.immediate.auditHeat ?? 0), 0, 100).toFixed(1),
  );

  const minister =
    choiceIndex === 2 && choice.id.startsWith('lev_minister_')
      ? state.characters.find((c) => c.archetype === 'Trade Minister' && c.leverage >= 25)
      : undefined;

  return {
    choice,
    cashDeltaM: Number((nextCashM - state.cashM).toFixed(1)),
    rdDelta: Number((nextRd - state.rdPoints).toFixed(1)),
    tensionDelta: Number((nextTension - state.tension).toFixed(1)),
    marketShareDelta: Number((nextShare - state.marketShare).toFixed(1)),
    auditHeatDelta: Number((nextAudit - state.auditHeat).toFixed(1)),
    isSupplyMitigated,
    costMitigation,
    ministerIdUsed: minister?.id ?? null,
  };
}

export function resolveEvent(
  state: GameState,
  choiceIndex: 0 | 1 | 2,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  if (!state.pendingEvent) return { state, ok: false, error: 'No pending event.' };
  const event = EVENT_BY_ID[state.pendingEvent.eventId];
  if (!event) return { state, ok: false, error: 'Event definition missing.' };

  const preview = previewEventChoiceDeltas(state, event, choiceIndex);
  if (!preview) {
    return {
      state,
      ok: false,
      error:
        choiceIndex === 2
          ? 'Conditional leverage choice is not available.'
          : 'Invalid event choice index.',
    };
  }

  const { choice, isSupplyMitigated, costMitigation, ministerIdUsed } = preview;
  const rawCash = choice.immediate.cashM ?? 0;
  const adjCash = preview.cashDeltaM;

  const nextEffects = [...state.activeEffects];
  if (choice.ongoing) {
    const mods = { ...choice.ongoing.modifiers };
    if (isSupplyMitigated && mods.defectMultiplier && mods.defectMultiplier > 1) {
      mods.defectMultiplier = 1 + (mods.defectMultiplier - 1) * costMitigation;
    }
    nextEffects.push({
      id: `eff_${event.id}_${state.quarter}_${choice.id}`,
      sourceEventId: event.id,
      label: choice.ongoing.label,
      remainingQuarters: choice.ongoing.durationQuarters,
      delayQuarters: choice.ongoing.delayQuarters ?? 0,
      modifiers: mods,
    });
  }

  // Consume 15 political leverage when invoking an allied Trade Minister backchannel
  const nextCharacters = ministerIdUsed
    ? state.characters.map((c) =>
        c.id === ministerIdUsed ? { ...c, leverage: clamp(c.leverage - 15, 0, 100) } : c,
      )
    : state.characters;

  const fabUnlock = addUnique(state.unlockedFabipedia, [event.fabipediaId]);

  const draft: GameState = {
    ...state,
    cashM: Number((state.cashM + preview.cashDeltaM).toFixed(1)),
    rdPoints: Number((state.rdPoints + preview.rdDelta).toFixed(1)),
    tension: Number((state.tension + preview.tensionDelta).toFixed(1)),
    marketShare: Number((state.marketShare + preview.marketShareDelta).toFixed(1)),
    auditHeat: Number((state.auditHeat + preview.auditHeatDelta).toFixed(1)),
    characters: nextCharacters,
    activeEffects: nextEffects,
    pendingEvent: null,
    unlockedFabipedia: fabUnlock.next,
    recentFabipediaUnlocks: fabUnlock.added,
    visualCues: [
      {
        id: `cue_ev_${event.id}_${state.quarter}`,
        x: 3,
        y: 2,
        text: isSupplyMitigated && rawCash < 0 ? `Shielded! (${adjCash}M)` : choice.label.slice(0, 22),
        tone: adjCash >= 0 && (choice.immediate.tension ?? 0) <= 0 ? 'positive' : 'info',
        quarter: state.quarter,
      },
    ],
  };

  const evaluated = evaluateCampus(draft);
  const nextStatus = checkVictoryOrDefeat({
    ...draft,
    grid: evaluated.updatedGrid,
    resources: evaluated.resources,
    yieldBreakdown: evaluated.yieldBreakdown,
  });

  return {
    ok: true,
    state: {
      ...draft,
      lowestCashM: Math.min(state.lowestCashM, draft.cashM),
      grid: evaluated.updatedGrid,
      resources: evaluated.resources,
      yieldBreakdown: evaluated.yieldBreakdown,
      status: nextStatus,
    },
  };
}

function checkVictoryOrDefeat(state: GameState): GameState['status'] {
  if (state.status !== 'playing') return state.status;
  const diff = DIFFICULTIES[state.difficulty];

  // Check instant embargo defeat
  if (state.tension >= 100) return 'lost_embargo';

  // Check bankruptcy
  if (state.cashM < diff.bankruptcyFloorM) return 'lost_bankrupt';

  // Check Story Act / Scenario objectives first if running a handcrafted scenario
  if (!state.endlessMode && state.scenarioId) {
    const scen = evaluateScenarioProgress(state);
    if (scen.completed) return 'won';
    if (scen.expired) return 'lost_timeout';
    return 'playing';
  }

  // Check Commercial Victory (2nm or 1.4nm at >=75% yield & >=35% share)
  const isVictoryNode = (VICTORY_TARGET.requiredNodes as readonly string[]).includes(
    state.activeNode,
  );
  if (
    !state.endlessMode &&
    isVictoryNode &&
    state.yieldBreakdown.yieldPct >= VICTORY_TARGET.minYieldPct &&
    state.marketShare >= VICTORY_TARGET.minMarketShare
  ) {
    return 'won';
  }

  // Check Corporate Takeover Dominance Victory (3+ corps acquired incl. >=1 Foundry & >=30% share)
  const corpBonus = getOwnedCorpBonuses(state.corps ?? []);
  if (
    !state.endlessMode &&
    corpBonus.ownedCount >= 3 &&
    corpBonus.ownedFoundryCount >= 1 &&
    state.marketShare >= 30
  ) {
    return 'won_takeover';
  }

  // Check Space Hegemony Victory (2+ Orbital AI Core launches at >=72% yield)
  if (
    !state.endlessMode &&
    state.unlockedTechs.includes('space_orbital_datacenter') &&
    state.orbitalCoreLaunches >= 2 &&
    state.yieldBreakdown.yieldPct >= 72
  ) {
    return 'won_space';
  }

  // Check campaign quarter limit (40 default, or custom mod pack quartersLimit)
  const limit = state.quartersLimit || CAMPAIGN_QUARTERS;
  if (!state.endlessMode && state.quarter > limit) {
    return 'lost_timeout';
  }

  return 'playing';
}

function maybeDrawEvent(state: GameState): { eventId: string | null; nextRngState: number } {
  const diff = DIFFICULTIES[state.difficulty];
  if (state.quarter < 2) return { eventId: null, nextRngState: state.rngState };
  if (state.quartersSinceLastEvent < diff.eventFrequencyQuarters - 1) {
    return { eventId: null, nextRngState: state.rngState };
  }

  const rollStep = nextRngStep(state.rngState);
  let rng = rollStep.nextState;
  const triggerProb =
    state.quartersSinceLastEvent >= diff.eventFrequencyQuarters + 1 ? 0.85 : 0.48;
  if (rollStep.value > triggerProb) {
    return { eventId: null, nextRngState: rng };
  }

  const recentSet = new Set(state.eventHistory.slice(-4));
  const frontierPoolEnabled =
    isExpansionEnabled(state.enabledExpansions, 'exp1_frontier_horizons') &&
    (state.corps.length > 11 ||
      state.regionId === 'alpine-quantum' ||
      state.regionId === 'lunar-ridge');
  const candidates = GAME_EVENTS.filter((e) => {
    if (e.minQuarter > state.quarter || recentSet.has(e.id)) return false;
    if (!frontierPoolEnabled && e.fabipediaId.startsWith('exp1_')) return false;
    return true;
  });
  if (candidates.length === 0) return { eventId: null, nextRngState: rng };

  const mutMod = getMutatorModifiers(state.activeMutators);
  const eventWeight = (e: (typeof GAME_EVENTS)[number]) => {
    const baseW = Math.max(0.1, e.regionWeights[state.regionId] ?? 1);
    const isSolarOrGrid =
      e.id === 'grid_brownout' || e.id === 'x_class_solar_flare' || e.id === 'super_typhoon';
    return isSolarOrGrid ? baseW * mutMod.solarHazardWeightMultiplier : baseW;
  };
  const totalWeight = candidates.reduce((sum, e) => sum + eventWeight(e), 0);
  const pickStep = nextRngStep(rng);
  rng = pickStep.nextState;
  let cursor = pickStep.value * totalWeight;
  let chosen = candidates[0]!;
  for (const e of candidates) {
    cursor -= eventWeight(e);
    if (cursor <= 0) {
      chosen = e;
      break;
    }
  }

  return { eventId: chosen.id, nextRngState: rng };
}

export function advanceQuarter(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  if (state.pendingEvent) return state; // Must resolve event first
  const tStart = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // 1. Evaluate current quarter output
  const evalNow = evaluateCampus(state);
  const res = evalNow.resources;
  const yld = evalNow.yieldBreakdown;

  // 2. Step Milestone 3 & 4 deterministic subsystems (Corps, Supply, Logistics, Scientists, Characters)
  let rngCursor = state.rngState;
  const corpStep = stepCorporationsQuarter(
    state.corps,
    rngCursor,
    state.quarter + 1,
    state.cashM + res.netCashM,
    state.marketShare,
    state.tension,
    state.incomingTakeoverBid,
  );
  rngCursor = corpStep.nextRngState;

  const supplyStep = stepSupplyChainQuarter(state.supplyChain, rngCursor, state.tension);
  rngCursor = supplyStep.nextRngState;
  const supplyModNext = evaluateSupplyChainModifiers(supplyStep.nextMaterials);

  const logStep = stepLogisticsQuarter(state.logistics, rngCursor, state.tension);
  rngCursor = logStep.nextRngState;

  const sciStep = stepScientistsQuarter(state.scientists, rngCursor, state.nonPoachQuarters > 0);
  rngCursor = sciStep.nextRngState;

  const charStep = stepCharactersQuarter(state.characters, rngCursor, state.auditHeat);
  rngCursor = charStep.nextRngState;

  // Milestone 5: Macro Economy cycle transition + Autonomous Rival AI turn
  const mutMod = getMutatorModifiers(state.activeMutators);
  const prevRivalRank = computePlayerValuationRank(
    computePlayerValuationM(state),
    state.corps,
  ).rank;
  const macroStep = stepMacroEconomyQuarter(
    state.macro,
    rngCursor,
    state.unlockedTechs.length,
    res.metrologyCoverage,
    mutMod.fastMacroCycles,
  );
  rngCursor = macroStep.nextRngState;

  const aiStep = stepRivalAIQuarter({
    corps: corpStep.nextCorps,
    scientists: sciStep.nextScientists,
    supplyChain: supplyStep.nextMaterials,
    macro: macroStep.nextMacro,
    quarter: state.quarter + 1,
    rngState: rngCursor,
    playerAuditHeat: state.auditHeat,
    playerMarketShare: state.marketShare,
    difficulty: state.difficulty,
    honeytrapActive: state.honeytrapQuarters > 0,
    nonPoachActive: state.nonPoachQuarters > 0,
    doctrineOverrides: state.activeModPack?.rivalDoctrines,
    actThresholdBonus: mutMod.rivalActBonus,
  });
  rngCursor = aiStep.nextRngState;

  const whistlePenaltyM = charStep.whistleblowerTriggered ? 24 : 0;
  const whistleTension = charStep.whistleblowerTriggered ? 8 : 0;

  const skuStep = evaluateSkuPortfolio(
    state.skus,
    yld.effectiveDefectDensity,
    res.shippedUnits,
    state.quarter + 1,
    getScientistAggregates(aiStep.nextScientists).gpuRevenueMult *
      getMacroModifiers(macroStep.nextMacro).gpuMsrpMultiplier,
    supplyModNext.hbmAvailable,
    {
      hasCryoCoolingTech: state.unlockedTechs.includes('cryo_cooling'),
      hasThermalScientist: aiStep.nextScientists.some(
        (s) => s.recruited && s.specialty === 'Thermal/Microfluidics Engineer',
      ),
      hasCompilerScientist: aiStep.nextScientists.some(
        (s) => s.recruited && s.specialty === 'AI/Tensor Compiler Lead',
      ),
      unlockedTechCount: state.unlockedTechs.length,
      tension: state.tension,
      auditHeat: state.auditHeat,
      defenseTier: state.defenseTier,
      hasSpaceTech: state.unlockedTechs.includes('space_leo_sat'),
      nodeQuartersOnCurrent: state.nodeQuartersOnCurrent + 1,
    },
  );

  // Apply quarter cashflow (+ dividends - logistics penalty - whistleblower fine), R&D, share, tension
  const adjustedRevDelta = res.netCashM * logStep.revenuePenaltyMult + corpStep.dividendsM - whistlePenaltyM;
  const nextCashM = Number((state.cashM + adjustedRevDelta).toFixed(1));
  const nextRd = Number((state.rdPoints + res.rdPerQuarter + aiStep.playerRdBonus).toFixed(1));
  const nextTension = Number(
    clamp(
      state.tension + res.tensionDelta + whistleTension + aiStep.playerTensionDelta,
      mutMod.tensionFloor,
      100,
    ).toFixed(1),
  );
  const nextShare = Number(clamp(state.marketShare + res.marketShareDelta, 1, 95).toFixed(1));
  const nextQuarter = state.quarter + 1;
  const nextStreaks = stepStreaksQuarter(state.streaks ?? createInitialStreakState(), {
    yieldPct: yld.yieldPct,
    shippedUnits: res.shippedUnits,
    tension: nextTension,
    prevMarketShare: state.marketShare,
    nextMarketShare: nextShare,
    auditHeat: state.auditHeat,
    whistleblowerTriggered: Boolean(charStep.whistleblowerTriggered),
    majorDefectScandal: yld.yieldPct < 45 && res.waferStarts > 0,
  });
  const nextSuspicion = clamp(state.suspicion - (state.honeytrapQuarters > 0 ? 8 : 4), 0, 100);
  const nextAuditHeat = clamp(state.auditHeat - 4, 0, 100);
  const nextLaunchCountdown = state.unlockedTechs.includes('space_leo_sat')
    ? Math.max(0, state.launchWindowCountdown - 1)
    : 0;

  // 3. Tick active & delayed effects
  const nextEffects: ActiveEffect[] = [];
  for (const eff of state.activeEffects) {
    if (eff.delayQuarters > 0) {
      nextEffects.push({ ...eff, delayQuarters: eff.delayQuarters - 1 });
    } else if (eff.remainingQuarters > 1) {
      nextEffects.push({ ...eff, remainingQuarters: eff.remainingQuarters - 1 });
    }
  }

  // 4. Generate rich visual feedback cues over campus tiles
  const cues: VisualCue[] = [];
  let lithoPos: { x: number; y: number } | null = null;
  let hotPos: { x: number; y: number } | null = null;
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const b = evalNow.updatedGrid[y]?.[x]?.building;
      if (!b) continue;
      if (b.type === 'litho_bay' && !lithoPos) lithoPos = { x, y };
      if (b.health === 'critical' && !hotPos) hotPos = { x, y };
    }
  }
  if (lithoPos) {
    cues.push({
      id: `cue_net_${nextQuarter}`,
      x: lithoPos.x,
      y: lithoPos.y,
      text: res.netCashM >= 0 ? `+$${Math.round(res.netCashM)}M` : `-$${Math.abs(Math.round(res.netCashM))}M`,
      tone: res.netCashM >= 0 ? 'positive' : 'danger',
      quarter: nextQuarter,
    });
    if (yld.yieldPct >= 78) {
      cues.push({
        id: `cue_clean_${nextQuarter}`,
        x: Math.min(GRID_COLS - 1, lithoPos.x + 1),
        y: lithoPos.y,
        text: `Clean Batch! ${Math.round(yld.yieldPct)}%`,
        tone: 'positive',
        quarter: nextQuarter,
      });
    }
  }
  if (hotPos) {
    const label =
      res.coolingCapacity < res.thermalLoad
        ? 'Too Hot!'
        : res.upwSupplyML < res.upwDemandML
          ? 'Low Water!'
          : 'Power Sag!';
    cues.push({
      id: `cue_warn_${nextQuarter}`,
      x: hotPos.x,
      y: hotPos.y,
      text: label,
      tone: 'danger',
      quarter: nextQuarter,
    });
  }

  // 5. Roll deterministic event check
  const draftBeforeEvent: GameState = {
    ...state,
    rngState: rngCursor,
    quarter: nextQuarter,
    cashM: nextCashM,
    rdPoints: nextRd,
    tension: nextTension,
    marketShare: nextShare,
    nodeQuartersOnCurrent: state.nodeQuartersOnCurrent + 1,
    activeEffects: nextEffects,
    grid: evalNow.updatedGrid,
    totalRevenueM: Number((state.totalRevenueM + res.revenueM).toFixed(1)),
    peakYieldPct: Math.max(state.peakYieldPct, yld.yieldPct),
    peakMarketShare: Math.max(state.peakMarketShare, nextShare),
    corps: aiStep.nextCorps,
    corpDeals: corpStep.nextDeals,
    incomingTakeoverBid: corpStep.incomingBid,
    suspicion: nextSuspicion,
    honeytrapQuarters: Math.max(0, state.honeytrapQuarters - 1),
    launchWindowCountdown: nextLaunchCountdown,
    characters: charStep.nextCharacters,
    scientists: aiStep.nextScientists,
    skus: skuStep.updatedSkus,
    supplyChain: aiStep.nextSupplyChain,
    supplyBottlenecks: evaluateSupplyChainModifiers(aiStep.nextSupplyChain).bottlenecks,
    logistics: logStep.nextLogistics,
    auditHeat: nextAuditHeat,
    nonPoachQuarters: Math.max(0, state.nonPoachQuarters - 1),
    macro: macroStep.nextMacro,
    worldWire: aiStep.worldWire,
    rivalPriceWarDelta: aiStep.playerRevenueMultDelta,
    bridgeLoanQuartersLeft: Math.max(0, state.bridgeLoanQuartersLeft - 1),
    opsThisQuarter: 0,
    supplierSwitchesThisQuarter: 0,
    backroomCooldowns: Object.fromEntries(
      Object.entries(state.backroomCooldowns ?? {})
        .map(([k, v]) => [k, v - 1] as const)
        .filter(([, v]) => v > 0),
    ),
  };

  // Mindustry-inspired 1-quarter Early-Warning Crisis Radar:
  // If a crisis was telegraphed last quarter (eta === 1), it strikes now; otherwise roll a new 1-qtr radar warning!
  let triggeredEventId: string | null = null;
  let nextUpcomingCrisis = state.upcomingCrisis;
  let postEventRng = draftBeforeEvent.rngState;

  if (state.upcomingCrisis && state.upcomingCrisis.etaQuarters <= 1) {
    triggeredEventId = state.upcomingCrisis.eventId;
    nextUpcomingCrisis = null;
  } else if (state.upcomingCrisis && state.upcomingCrisis.etaQuarters > 1) {
    nextUpcomingCrisis = {
      ...state.upcomingCrisis,
      etaQuarters: state.upcomingCrisis.etaQuarters - 1,
    };
  } else {
    const evDraw = maybeDrawEvent(draftBeforeEvent);
    postEventRng = evDraw.nextRngState;
    if (evDraw.eventId) {
      const upcomingSpec = EVENT_BY_ID[evDraw.eventId];
      if (upcomingSpec && nextQuarter <= 3) {
        // Early game: fire directly on Q2-Q3 if drawn, or telegraph from Q4+
        triggeredEventId = evDraw.eventId;
      } else if (upcomingSpec) {
        nextUpcomingCrisis = {
          eventId: upcomingSpec.id,
          title: upcomingSpec.title,
          category: upcomingSpec.category,
          etaQuarters: 1,
          counterHint: getCrisisCounterHint(upcomingSpec.id),
        };
      }
    }
  }
  const triggeredEvent = triggeredEventId ? EVENT_BY_ID[triggeredEventId] : undefined;

  const activeWeather: GameState['activeWeather'] =
    triggeredEventId === 'super_typhoon'
      ? 'typhoon'
      : triggeredEventId === 'seismic_tremor'
        ? 'quake'
        : triggeredEventId === 'grid_brownout' || res.powerSupplyMW < res.powerDemandMW
          ? 'brownout'
          : 'clear';

  const unlockCandidates: string[] = [];
  if (triggeredEvent) unlockCandidates.push(triggeredEvent.fabipediaId);
  if (nextShare >= 20) unlockCandidates.push('region_foundry_econ');
  if (res.coolingCapacity < res.thermalLoad) unlockCandidates.push('tech_thermal_drift');
  if (res.cleanroomScore >= 60) unlockCandidates.push('tech_cleanroom_iso');

  const fabUnlock = addUnique(state.unlockedFabipedia, unlockCandidates);

  // 6. Re-evaluate next quarter's live projection after effect expiry & node maturity
  const postDraft: GameState = {
    ...draftBeforeEvent,
    rngState: postEventRng,
    activeWeather,
    upcomingCrisis: nextUpcomingCrisis,
    pendingEvent: triggeredEventId
      ? { eventId: triggeredEventId, quarter: nextQuarter }
      : null,
    eventHistory: triggeredEventId
      ? [...state.eventHistory, triggeredEventId]
      : state.eventHistory,
    quartersSinceLastEvent: triggeredEventId ? 0 : state.quartersSinceLastEvent + 1,
    unlockedFabipedia: fabUnlock.next,
    recentFabipediaUnlocks: fabUnlock.added,
    visualCues: cues,
  };

  const evalNext = evaluateCampus(postDraft);
  const nextStatus = checkVictoryOrDefeat({
    ...postDraft,
    grid: evalNext.updatedGrid,
    resources: evalNext.resources,
    yieldBreakdown: evalNext.yieldBreakdown,
  });

  // Don't pop a new event if the campaign just ended
  const finalPendingEvent = nextStatus === 'playing' ? postDraft.pendingEvent : null;
  const triggeredStoryBeat =
    nextStatus === 'playing' && !finalPendingEvent
      ? findTriggeredStoryBeat({ ...postDraft, status: nextStatus })
      : null;

  const headline =
    nextStatus === 'won'
      ? `Victory! Reached ${postDraft.activeNode} at ${evalNext.yieldBreakdown.yieldPct.toFixed(1)}% yield & ${nextShare.toFixed(1)}% share!`
      : nextStatus === 'lost_embargo'
        ? 'Total Geopolitical Embargo — Tension hit 100.'
        : nextStatus === 'lost_bankrupt'
          ? 'Campus Insolvency — Cash reserves exhausted.'
          : nextStatus === 'lost_timeout'
            ? '40-Quarter Campaign Completed.'
            : triggeredEvent
              ? `Alert: ${triggeredEvent.title}`
              : `Q${state.quarter} shipped ${res.shippedUnits.toFixed(1)}k units at ${yld.yieldPct.toFixed(0)}% yield (${res.netCashM >= 0 ? '+' : ''}$${res.netCashM.toFixed(0)}M).`;

  const nextHistory = [
    ...state.history,
    {
      quarter: nextQuarter,
      cashM: nextCashM,
      yieldPct: evalNext.yieldBreakdown.yieldPct,
      tension: nextTension,
      marketShare: nextShare,
      rdPoints: nextRd,
      activeNode: postDraft.activeNode,
    },
  ];

  const tEnd = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const draftBeforeContracts: GameState = {
    ...postDraft,
    streaks: nextStreaks,
    lowestCashM: Math.min(state.lowestCashM, nextCashM),
    status: nextStatus,
    pendingEvent: finalPendingEvent,
    pendingStoryBeatId: triggeredStoryBeat ? triggeredStoryBeat.id : state.pendingStoryBeatId,
    grid: evalNext.updatedGrid,
    resources: evalNext.resources,
    yieldBreakdown: evalNext.yieldBreakdown,
    history: nextHistory,
    lastTickMs: Number(Math.max(0.01, tEnd - tStart).toFixed(3)),
    lastSummary: {
      quarter: state.quarter,
      revenueM: res.revenueM,
      upkeepM: res.upkeepM,
      netCashM: res.netCashM,
      yieldPct: yld.yieldPct,
      marketShare: nextShare,
      tension: nextTension,
      rdEarned: res.rdPerQuarter,
      headline,
      eventTriggered: triggeredEvent?.title,
      newlyUnlockedFabipedia: fabUnlock.added,
    },
  };

  // Evaluate active Side Contracts + offer 1-2 fresh contracts on new Era boundaries
  const contractStep = evaluateSideContracts(draftBeforeContracts, { quarterTick: true });
  let updatedContracts = contractStep.nextContracts;
  let nextContractEra = state.lastContractEraOffered ?? 1;
  const currentEra = getContractEra(nextQuarter);
  const activeOrOfferedCount = updatedContracts.filter(
    (c) => c.status === 'active' || c.status === 'offered',
  ).length;
  if (currentEra > nextContractEra && activeOrOfferedCount < 2) {
    const freshOffers = generateEraSideContracts(
      { ...draftBeforeContracts, sideContracts: updatedContracts },
      currentEra,
      mutMod.grantCashMultiplier,
    );
    updatedContracts = [...updatedContracts, ...freshOffers].slice(0, 3);
    nextContractEra = currentEra;
  }

  const settledCashM = Number((draftBeforeContracts.cashM + contractStep.cashDeltaM).toFixed(1));
  const settledRd = Number((draftBeforeContracts.rdPoints + contractStep.rdDelta).toFixed(1));
  const settledTension = Number(
    clamp(
      draftBeforeContracts.tension + contractStep.tensionDelta,
      mutMod.tensionFloor,
      100,
    ).toFixed(1),
  );
  const settledShare = Number(
    clamp(draftBeforeContracts.marketShare + contractStep.marketShareDelta, 1, 95).toFixed(1),
  );
  const settledSupply = contractStep.sootheSupplyRisk
    ? draftBeforeContracts.supplyChain.map((m) => ({
        ...m,
        disruptedQuarters: 0,
      }))
    : draftBeforeContracts.supplyChain;

  const nextValuationM = computePlayerValuationM({
    ...draftBeforeContracts,
    cashM: settledCashM,
    marketShare: settledShare,
  });
  const rankNow = computePlayerValuationRank(nextValuationM, draftBeforeContracts.corps);
  const pressStats = computePortfolioPressStats(draftBeforeContracts.skus);
  const yieldBonusPct = getCleanBatchYieldBonusPct(nextStreaks.cleanBatch);
  const yieldBonusCashM = getCleanBatchBonusCashM(nextStreaks.cleanBatch, res.revenueM);
  const streakMultiplier = computeStreakMultiplier(nextStreaks);

  let nextRewardCue: DiegeticRewardCue | null = state.lastRewardCue ?? null;
  let nextCueSeq = state.rewardCueSeq ?? 0;
  if (contractStep.completedNow.length > 0) {
    nextCueSeq += 1;
    nextRewardCue = {
      kind: 'contract_complete',
      quarter: nextQuarter,
      seq: nextCueSeq,
      label: contractStep.completedNow[0]!.title,
    };
  } else if (nextStreaks.cleanBatch >= 2) {
    nextCueSeq += 1;
    nextRewardCue = {
      kind: 'clean_batch',
      quarter: nextQuarter,
      seq: nextCueSeq,
      label: `Clean Batch x${nextStreaks.cleanBatch}`,
    };
  }

  const nextNemesis = evaluateNemesisSnapshot({
    quarter: nextQuarter,
    playerMarketShare: settledShare,
    playerNode: draftBeforeContracts.activeNode,
    playerValuationM: nextValuationM,
    skus: draftBeforeContracts.skus,
    corps: draftBeforeContracts.corps,
    prevNemesis: state.nemesis ?? null,
  });

  const finalState: GameState = {
    ...draftBeforeContracts,
    cashM: settledCashM,
    lowestCashM: Math.min(draftBeforeContracts.lowestCashM, settledCashM),
    rdPoints: settledRd,
    tension: settledTension,
    marketShare: settledShare,
    supplyChain: settledSupply,
    sideContracts: updatedContracts,
    contractsCompleted:
      (state.contractsCompleted ?? 0) + contractStep.completedNow.length,
    lastContractEraOffered: nextContractEra,
    nemesis: nextNemesis,
    rewardCueSeq: nextCueSeq,
    lastRewardCue: nextRewardCue,
    lastQuarterTally: {
      quarter: state.quarter,
      revenueM: res.revenueM,
      netCashM: Number((res.netCashM + contractStep.cashDeltaM).toFixed(1)),
      yieldPct: yld.yieldPct,
      yieldBonusPct,
      yieldBonusCashM,
      pressScoreDelta: pressStats.deltaFromBaseline,
      latestPressScore: pressStats.latestScore,
      streakMultiplier,
      rivalRank: rankNow.rank,
      rivalRankDelta: prevRivalRank - rankNow.rank,
      totalRankedFirms: rankNow.total,
      cleanBatchStreak: nextStreaks.cleanBatch,
      harmonicPitchStep: getStreakHarmonicStep(nextStreaks.cleanBatch),
    },
  };
  const keyNote = triggeredEvent?.title ?? aiStep.worldWire[0]?.headline;
  finalState.chronicle = [...state.chronicle, captureChronicleSnapshot(finalState, keyNote)];
  const newAch = evaluateAchievements(finalState, finalState.unlockedAchievements);
  return {
    ...finalState,
    unlockedAchievements: [...finalState.unlockedAchievements, ...newAch],
    recentAchievements: newAch,
  };
}

export function advanceMultipleQuarters(
  state: GameState,
  count: number,
): { state: GameState; quartersAdvanced: number } {
  let current = state;
  let advanced = 0;
  const steps = Math.max(1, Math.min(12, Math.floor(count)));
  for (let i = 0; i < steps; i++) {
    if (current.status !== 'playing' || current.pendingEvent || current.pendingStoryBeatId) break;
    current = advanceQuarter(current);
    advanced++;
    if (current.status !== 'playing' || current.pendingEvent || current.pendingStoryBeatId) break;
  }
  return { state: current, quartersAdvanced: advanced };
}

export function previewStoryBeatChoiceDeltas(
  state: GameState,
  beat: StoryBeat,
  choiceIndex: 0 | 1,
) {
  if (choiceIndex !== 0 && choiceIndex !== 1) return null;
  const ch = beat.choices[choiceIndex];
  if (!ch) return null;
  const mutMod = getMutatorModifiers(state.activeMutators);
  const nextCashM = Number((state.cashM + (ch.cashDeltaM ?? 0)).toFixed(1));
  const nextRd = Number((state.rdPoints + (ch.rdDelta ?? 0)).toFixed(1));
  const nextTension = Number(
    clamp(state.tension + (ch.tensionDelta ?? 0), mutMod.tensionFloor, 100).toFixed(1),
  );
  const nextShare = Number(
    clamp(state.marketShare + (ch.marketShareDelta ?? 0), 1, 95).toFixed(1),
  );
  const nextAudit = Number(
    clamp(state.auditHeat + (ch.auditHeatDelta ?? 0), 0, 100).toFixed(1),
  );
  return {
    choice: ch,
    cashDeltaM: Number((nextCashM - state.cashM).toFixed(1)),
    rdDelta: Number((nextRd - state.rdPoints).toFixed(1)),
    tensionDelta: Number((nextTension - state.tension).toFixed(1)),
    marketShareDelta: Number((nextShare - state.marketShare).toFixed(1)),
    auditHeatDelta: Number((nextAudit - state.auditHeat).toFixed(1)),
  };
}

export function resolveStoryBeat(
  state: GameState,
  choiceIndex: 0 | 1,
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
  if (!state.pendingStoryBeatId) return { state, ok: false, message: 'No active story transmission.' };
  const beat = STORY_BEAT_BY_ID[state.pendingStoryBeatId];
  if (!beat) return { state: { ...state, pendingStoryBeatId: null }, ok: false, message: 'Unknown story beat.' };
  const preview = previewStoryBeatChoiceDeltas(state, beat, choiceIndex);
  if (!preview) return { state, ok: false, message: 'Invalid story choice.' };
  const ch = preview.choice;

  const fab = addUnique(state.unlockedFabipedia, [beat.fabipediaId]);
  const draft: GameState = {
    ...state,
    cashM: Number((state.cashM + preview.cashDeltaM).toFixed(1)),
    rdPoints: Number((state.rdPoints + preview.rdDelta).toFixed(1)),
    tension: Number((state.tension + preview.tensionDelta).toFixed(1)),
    marketShare: Number((state.marketShare + preview.marketShareDelta).toFixed(1)),
    auditHeat: Number((state.auditHeat + preview.auditHeatDelta).toFixed(1)),
    storyFlags: Array.from(new Set([...state.storyFlags, ch.setsFlag])),
    seenStoryBeatIds: Array.from(new Set([...state.seenStoryBeatIds, beat.id])),
    pendingStoryBeatId: null,
    unlockedFabipedia: fab.next,
    recentFabipediaUnlocks: fab.added,
    visualCues: [
      {
        id: `cue_story_${state.quarter}_${ch.id}`,
        x: 2,
        y: 2,
        text: ch.effectText.split(',')[0] ?? 'Story Decision!',
        tone: 'info',
        quarter: state.quarter,
      },
    ],
  };

  const ev = evaluateCampus(draft);
  return {
    ok: true,
    message: `${beat.speakerName}: "${ch.label}" locked in (${ch.effectText}).`,
    state: {
      ...draft,
      lowestCashM: Math.min(state.lowestCashM, draft.cashM),
      grid: ev.updatedGrid,
      resources: ev.resources,
      yieldBreakdown: ev.yieldBreakdown,
    },
  };
}

export function enableEndlessMode(state: GameState): GameState {
  if (
    state.status !== 'won' &&
    state.status !== 'won_space' &&
    state.status !== 'won_takeover' &&
    !state.endlessMode
  ) {
    return state;
  }
  return {
    ...state,
    endlessMode: true,
    status: 'playing',
  };
}

/**
 * Hardware-Tycoon-inspired Emergency CapEx Bridge Loan (+$90M one-time restructuring lifeline)
 * with quarterly debt service tied to live macro.interestRatePct (clamped >= 2.5% so repayment > principal).
 */
export function takeEmergencyBridgeLoan(
  state: GameState,
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
  if (state.bridgeLoanTaken) {
    return { state, ok: false, message: 'Emergency Bridge Credit Line already used this campaign.' };
  }
  const rate = clamp(state.macro?.interestRatePct ?? 4.0, 2.5, 12.0);
  const qtrPayment = Number((15 + rate * 1.1).toFixed(1));
  const draft: GameState = {
    ...state,
    cashM: Number((state.cashM + 90).toFixed(1)),
    bridgeLoanTaken: true,
    bridgeLoanQuartersLeft: 6,
    visualCues: [
      {
        id: `cue_loan_${state.quarter}`,
        x: 2,
        y: 2,
        text: '+$90M Bridge Credit!',
        tone: 'warning',
        quarter: state.quarter,
      },
    ],
  };
  const ev = evaluateCampus(draft);
  return {
    ok: true,
    message: `Secured +$90M CapEx Bridge Loan ($${qtrPayment}M/qtr repayment for 6 quarters at ${rate.toFixed(1)}% macro rate).`,
    state: {
      ...draft,
      grid: ev.updatedGrid,
      resources: ev.resources,
      yieldBreakdown: ev.yieldBreakdown,
    },
  };
}

/**
 * shapez-inspired Smart Auto-Step: advances up to maxQuarters, stopping cleanly on
 * any Event, Crisis Radar warning, newly affordable Tech, open Launch Window, or utility deficit.
 */
export function advanceUntilAlert(
  state: GameState,
  maxQuarters = 8,
): { state: GameState; quartersAdvanced: number; stopReason: string } {
  let cur = state;
  let ran = 0;
  let stopReason = `Simulated ${maxQuarters} quarters`;

  for (let i = 0; i < maxQuarters; i++) {
    if (cur.status !== 'playing' || cur.pendingEvent || cur.pendingStoryBeatId) break;
    const prevTechReady = cur.rdPoints;
    cur = advanceQuarter(cur);
    ran++;
    if (cur.status !== 'playing') {
      stopReason = 'Campaign ended';
      break;
    }
    if (cur.pendingStoryBeatId) {
      stopReason = 'Story Transmission incoming';
      break;
    }
    if (cur.pendingEvent) {
      stopReason = 'Event requires decision';
      break;
    }
    if (cur.upcomingCrisis) {
      stopReason = `Radar: ${cur.upcomingCrisis.title} (${cur.upcomingCrisis.etaQuarters}q)`;
      break;
    }
    const r = cur.resources;
    if (
      r.powerSupplyMW < r.powerDemandMW ||
      r.upwSupplyML < r.upwDemandML ||
      r.coolingCapacity < r.thermalLoad
    ) {
      stopReason = 'Utility bottleneck detected';
      break;
    }
    if (cur.unlockedTechs.includes('space_leo_sat') && cur.launchWindowCountdown === 0) {
      stopReason = 'Orbital Launch Window open!';
      break;
    }
    if (prevTechReady < 28 && cur.rdPoints >= 28) {
      stopReason = 'R&D breakthrough ready';
      break;
    }
  }
  return { state: cur, quartersAdvanced: ran, stopReason };
}

/**
 * Reference un-packed JS campus evaluator preserved strictly for bit-exact parity testing
 * and performance benchmarking against the packed typed-array kernel.
 */
export function evaluateCampusReferenceJS(state: GameState): {
  powerSupplyMW: number;
  powerDemandMW: number;
  upwSupplyML: number;
  upwDemandML: number;
  coolingCapacity: number;
  thermalLoad: number;
  waferStarts: number;
} {
  const region = REGIONS[state.regionId];
  const node = PROCESS_NODES[state.activeNode];
  const tech = getTechAggregate(state.unlockedTechs);
  const eff = getActiveEffectsAggregate(state.activeEffects);
  const corpBonus = getOwnedCorpBonuses(state.corps ?? []);
  const sciBonus = getScientistAggregates(state.scientists ?? []);

  let powerSupplyMW =
    BASE_GRID_POWER_MW * region.modifiers.powerMultiplier * tech.powerSupplyMultiplier * eff.powerSupplyMultiplier;
  let powerDemandMW = 0;
  let upwSupplyML =
    BASE_UPW_ML * region.modifiers.upwMultiplier * tech.upwEfficiencyMultiplier * eff.upwSupplyMultiplier * corpBonus.upwMult * sciBonus.upwMult;
  let upwDemandML = 0;
  let coolingCapacity =
    BASE_COOLING_CAP * region.modifiers.coolingMultiplier * tech.coolingMultiplier * eff.coolingMultiplier * sciBonus.coolingMult;
  let thermalLoad = 0;
  let waferStarts = 0;

  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const tile = state.grid[y]?.[x];
      const b = tile?.building;
      if (!tile || !b) continue;
      const def = BUILDINGS[b.type];
      const scale = getLevelScale(b.level);
      const nbs = getNeighbors(state.grid, x, y);
      const syn = nbs.filter((n) => def.adjacencySynergies.includes(n.type)).length;
      const padMatch =
        (b.type === 'upw_plant' && tile.padBonus === 'aquifer') ||
        (b.type === 'cooling_tower' && tile.padBonus === 'geothermal_cool') ||
        (b.type === 'power_substation' && tile.padBonus === 'grid_trunk') ||
        ((b.type === 'litho_bay' || b.type === 'cleanroom_hepa') && tile.padBonus === 'clean_foundation');
      const adj = Math.min(0.32, syn * 0.08 + (padMatch ? 0.12 : 0));

      if (def.powerMW > 0) {
        powerSupplyMW += def.powerMW * scale * (1 + adj) * region.modifiers.powerMultiplier * tech.powerSupplyMultiplier * eff.powerSupplyMultiplier;
      } else if (def.powerMW < 0) {
        powerDemandMW += Math.abs(def.powerMW) * scale * (b.type === 'litho_bay' ? node.powerScale : 1);
      }
      if (def.upwML > 0) {
        upwSupplyML += def.upwML * scale * (1 + adj) * region.modifiers.upwMultiplier * tech.upwEfficiencyMultiplier * eff.upwSupplyMultiplier * corpBonus.upwMult * sciBonus.upwMult;
      } else if (def.upwML < 0) {
        upwDemandML += Math.abs(def.upwML) * scale * (b.type === 'litho_bay' ? node.upwScale : 1);
      }
      if (def.thermal > 0) {
        coolingCapacity += def.thermal * scale * (1 + adj) * region.modifiers.coolingMultiplier * tech.coolingMultiplier * eff.coolingMultiplier * sciBonus.coolingMult;
      } else if (def.thermal < 0) {
        const coolNb = nbs.filter((n) => n.type === 'cooling_tower').length;
        const hotNb = nbs.filter((n) => n.type === 'litho_bay' || n.type === 'packaging_fab').length;
        const uncooledBleed = coolNb === 0 ? hotNb * 0.08 : hotNb * 0.02;
        const localThermalFactor = Math.max(0.7, 1 - coolNb * 0.12 + uncooledBleed);
        thermalLoad += Math.abs(def.thermal) * scale * (b.type === 'litho_bay' ? node.thermalScale : 1) * localThermalFactor;
      }
      if (def.waferOutput > 0) {
        waferStarts += def.waferOutput * scale * (1 + adj * 0.65) * corpBonus.waferOutputMult;
      }
    }
  }
  return {
    powerSupplyMW: Number(powerSupplyMW.toFixed(1)),
    powerDemandMW: Number(powerDemandMW.toFixed(1)),
    upwSupplyML: Number(upwSupplyML.toFixed(1)),
    upwDemandML: Number(upwDemandML.toFixed(1)),
    coolingCapacity: Number(coolingCapacity.toFixed(1)),
    thermalLoad: Number(thermalLoad.toFixed(1)),
    waferStarts: Number(waferStarts.toFixed(1)),
  };
}

/**
 * Accepts an offered dynamic Side Contract and immediately checks whether live campus
 * conditions already satisfy instant milestones (e.g., Cleanroom Score or Dual-Sourcing).
 */
export function acceptContractAction(
  state: GameState,
  contractId: string,
): { state: GameState; ok: boolean; completedImmediately: boolean } {
  if (state.status !== 'playing') {
    return { state, ok: false, completedImmediately: false };
  }
  const res = acceptSideContract(state.sideContracts ?? [], contractId);
  if (!res.accepted) {
    return { state, ok: false, completedImmediately: false };
  }
  const draft: GameState = {
    ...state,
    sideContracts: res.contracts,
  };
  const check = evaluateSideContracts(draft);
  const doneNow = check.completedNow.length > 0;
  const mutMod = getMutatorModifiers(state.activeMutators);

  return {
    ok: true,
    completedImmediately: doneNow,
    state: applyContractEvalResult(draft, check, mutMod.tensionFloor),
  };
}

/**
 * Declines an optional Side Contract with strictly zero penalty.
 */
export function declineContractAction(
  state: GameState,
  contractId: string,
): { state: GameState; ok: boolean } {
  if (state.status !== 'playing') return { state, ok: false };
  const res = declineSideContract(state.sideContracts ?? [], contractId);
  if (!res.declined) return { state, ok: false };
  return {
    ok: true,
    state: {
      ...state,
      sideContracts: res.contracts,
    },
  };
}

/* ==================== PURE PRE-COMMIT FORECAST & GHOST-BUILD SELECTORS ==================== */

export interface BuildPlacementPreview {
  costM: number;
  affordable: boolean;
  synergyPct: number;
  padBonusMatch: boolean;
  netCashDeltaM: number;
  yieldDeltaPct: number;
  powerNetDeltaMW: number;
  upwNetDeltaML: number;
  thermalNetDelta: number;
  rdDelta: number;
}

/**
 * Computes exact pre-build net deltas using the real typed-array kernel before placing a building,
 * guaranteeing 100% parity between ghost-placement tooltips and actual post-build telemetry.
 */
export function previewBuildPlacement(
  state: GameState,
  x: number,
  y: number,
  type: BuildingType,
): BuildPlacementPreview | null {
  if (x < 0 || x >= GRID_COLS || y < 0 || y >= GRID_ROWS) return null;
  const tile = state.grid[y]?.[x];
  if (!tile || tile.building) return null;

  const costM = getEffectiveBuildCostM(state, type);
  const draftGrid = state.grid.map((row, ry) =>
    row.map((t, rx) =>
      rx === x && ry === y
        ? {
            ...t,
            building: {
              id: 'preview_ghost',
              type,
              level: 1 as const,
              x,
              y,
              builtQuarter: state.quarter,
              health: 'optimal' as const,
              adjacencyBonus: 0,
              investedCostM: costM,
            },
          }
        : t,
    ),
  );
  const after = evaluateCampus({ ...state, grid: draftGrid });
  const placedBuilding = after.updatedGrid[y]?.[x]?.building;
  const curRes = state.resources;
  const nxtRes = after.resources;
  const padMatch =
    (type === 'upw_plant' && tile.padBonus === 'aquifer') ||
    (type === 'cooling_tower' && tile.padBonus === 'geothermal_cool') ||
    (type === 'power_substation' && tile.padBonus === 'grid_trunk') ||
    ((type === 'litho_bay' || type === 'cleanroom_hepa') && tile.padBonus === 'clean_foundation');

  return {
    costM,
    affordable: state.cashM >= costM,
    synergyPct: Math.round((placedBuilding?.adjacencyBonus ?? 0) * 100),
    padBonusMatch: padMatch,
    netCashDeltaM: Number((nxtRes.netCashM - curRes.netCashM).toFixed(1)),
    yieldDeltaPct: Number((after.yieldBreakdown.yieldPct - state.yieldBreakdown.yieldPct).toFixed(1)),
    powerNetDeltaMW: Number(
      (nxtRes.powerSupplyMW - nxtRes.powerDemandMW - (curRes.powerSupplyMW - curRes.powerDemandMW)).toFixed(1),
    ),
    upwNetDeltaML: Number(
      (nxtRes.upwSupplyML - nxtRes.upwDemandML - (curRes.upwSupplyML - curRes.upwDemandML)).toFixed(1),
    ),
    thermalNetDelta: Number(
      (nxtRes.coolingCapacity - nxtRes.thermalLoad - (curRes.coolingCapacity - curRes.thermalLoad)).toFixed(1),
    ),
    rdDelta: nxtRes.rdPerQuarter - curRes.rdPerQuarter,
  };
}

export interface EndQuarterForecast {
  projectedCashDeltaM: number;
  projectedEndingCashM: number;
  powerHeadroomMW: number;
  upwHeadroomML: number;
  thermalHeadroom: number;
  packagingHeadroom: number;
  projectedYieldPct: number;
  projectedRdDelta: number;
  crisisRadarLabel: string;
  crisisSeverity: 'clear' | 'warning' | 'danger';
  nextPayoffLabel: string;
  microDecisionLabel: string;
}

/**
 * Computes the End-Quarter Forecast Strip & Civ-VI-style Next-Payoff Telegraph
 * BEFORE committing the turn so every single quarter Q1-Q40 surfaces clear agency & foresight.
 */
export function computeEndQuarterForecast(state: GameState): EndQuarterForecast {
  const r = state.resources;
  const dividendsEstM = (state.corps ?? []).reduce(
    (sum, c) => (c.playerStakePct > 0 ? sum + c.marketCapM * 0.014 * (c.playerStakePct / 100) : sum),
    0,
  );
  const projectedCashDeltaM = Number((r.netCashM + dividendsEstM).toFixed(1));
  const projectedEndingCashM = Number((state.cashM + projectedCashDeltaM).toFixed(1));
  const powerHeadroomMW = Number((r.powerSupplyMW - r.powerDemandMW).toFixed(1));
  const upwHeadroomML = Number((r.upwSupplyML - r.upwDemandML).toFixed(1));
  const thermalHeadroom = Number((r.coolingCapacity - r.thermalLoad).toFixed(1));
  const packagingHeadroom = Number((r.packagingCapacity - r.packagingDemand).toFixed(1));

  let crisisRadarLabel = 'Radar Clear';
  let crisisSeverity: EndQuarterForecast['crisisSeverity'] = 'clear';
  if (state.upcomingCrisis) {
    crisisRadarLabel = `${state.upcomingCrisis.title} in ${state.upcomingCrisis.etaQuarters}Q`;
    crisisSeverity = state.upcomingCrisis.etaQuarters <= 1 ? 'danger' : 'warning';
  } else if (state.tension >= 85) {
    crisisRadarLabel = `Embargo Redline (${Math.round(state.tension)}/100)`;
    crisisSeverity = 'danger';
  } else if (powerHeadroomMW < 0 || upwHeadroomML < 0 || thermalHeadroom < 0) {
    crisisRadarLabel =
      powerHeadroomMW < 0
        ? `Brownout (${powerHeadroomMW} MW)`
        : upwHeadroomML < 0
          ? `UPW Deficit (${upwHeadroomML} ML/day)`
          : `Thermal Drift (${thermalHeadroom} W)`;
    crisisSeverity = 'warning';
  }

  // Next-Payoff Telegraph (guaranteed non-empty every turn Q1-Q40)
  let nextPayoffLabel = '';
  const availableTechs = TECH_TREE.filter((t) => {
    if (state.unlockedTechs.includes(t.id)) return false;
    return t.prerequisites.every((p) => state.unlockedTechs.includes(p));
  }).sort((a, b) => a.costRd - b.costRd);

  const readyTech = availableTechs.find((t) => state.rdPoints >= t.costRd);
  const nextTech = availableTechs[0];
  const activeContract = (state.sideContracts ?? []).find((c) => c.status === 'active');

  if (readyTech) {
    nextPayoffLabel = `Tech Ready Now: ${readyTech.nickname}`;
  } else if (
    state.unlockedTechs.includes('space_leo_sat') &&
    state.launchWindowCountdown > 0 &&
    state.launchWindowCountdown <= 2
  ) {
    nextPayoffLabel = `Launch Window in ${state.launchWindowCountdown}Q`;
  } else if (activeContract && activeContract.target - activeContract.progress <= 2) {
    const rem = Math.max(1, activeContract.target - activeContract.progress);
    nextPayoffLabel = `${activeContract.title} (${rem} ${activeContract.unit} left)`;
  } else if (nextTech) {
    const etaQ = Math.max(1, Math.ceil((nextTech.costRd - state.rdPoints) / Math.max(1, r.rdPerQuarter)));
    nextPayoffLabel = `${nextTech.nickname} in ${etaQ}Q`;
  } else {
    const macroRem = Math.max(1, state.macro.phaseDuration - state.macro.quartersInPhase + 1);
    nextPayoffLabel = `Macro Shift in ${macroRem}Q`;
  }

  // Actionable Micro-Decision Telegraph (eliminates dead/empty turns across Q1-Q40)
  let microDecisionLabel = '';
  const offeredContract = (state.sideContracts ?? []).find((c) => c.status === 'offered');
  const poachSci = (state.scientists ?? []).find((s) => s.recruited && s.poachAlertActive);
  const burnedSci = (state.scientists ?? []).find((s) => s.recruited && s.burnout >= 68 && s.assignment !== 'sabbatical');
  const agingSku = (state.skus ?? []).find(
    (s) => s.active && (s.marketPhase === 'oversupply' || s.marketPhase === 'end_of_life'),
  );

  if (state.incomingTakeoverBid) {
    microDecisionLabel = `Defend ${state.incomingTakeoverBid.corpName} Bid!`;
  } else if (readyTech) {
    microDecisionLabel = `Unlock ${readyTech.nickname} (T)`;
  } else if (poachSci) {
    microDecisionLabel = `Counter-offer ${poachSci.name}`;
  } else if (offeredContract) {
    microDecisionLabel = `Review Contract: ${offeredContract.title}`;
  } else if (burnedSci) {
    microDecisionLabel = `Rest ${burnedSci.name} (Burnout ${burnedSci.burnout})`;
  } else if (agingSku) {
    microDecisionLabel = `Refresh Aging SKU: ${agingSku.architecture.codename}`;
  } else if (state.corpDeals.length > 0) {
    microDecisionLabel = `${state.corpDeals.length} Corp Pact${state.corpDeals.length === 1 ? '' : 's'} Open (G)`;
  } else {
    const cheapestCost = getEffectiveBuildCostM(state, 'upw_plant');
    microDecisionLabel =
      state.cashM >= cheapestCost + 18
        ? 'Expand / Upgrade Cleanroom Bay'
        : 'Bank Cash & Ramp Node Maturity';
  }

  return {
    projectedCashDeltaM,
    projectedEndingCashM,
    powerHeadroomMW,
    upwHeadroomML,
    thermalHeadroom,
    packagingHeadroom,
    projectedYieldPct: state.yieldBreakdown.yieldPct,
    projectedRdDelta: r.rdPerQuarter,
    crisisRadarLabel,
    crisisSeverity,
    nextPayoffLabel,
    microDecisionLabel,
  };
}
