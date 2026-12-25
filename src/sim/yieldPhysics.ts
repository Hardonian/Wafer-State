import type { NodeTier, YieldBreakdown, YieldFactorDetail } from './types';

export interface ProcessNodeSpec {
  tier: NodeTier;
  order: number;
  label: string;
  nickname: string;
  baseDefectDensity: number; // D0 in defects / cm^2
  dieAreaCm2: number; // effective reticle/die area A in cm^2
  revenuePerUnitM: number; // $M per shipped unit
  powerScale: number;
  upwScale: number;
  thermalScale: number;
  packagingDemandScale: number;
  targetCleanroom: number; // 0-100
  marketDemandWeight: number; // drives market share attraction
  victoryEligible: boolean;
}

export const PROCESS_NODES: Record<NodeTier, ProcessNodeSpec> = {
  '28nm': {
    tier: '28nm',
    order: 0,
    label: '28nm Planar',
    nickname: 'Workhorse Chips',
    baseDefectDensity: 0.22,
    dieAreaCm2: 0.85,
    revenuePerUnitM: 2.1,
    powerScale: 1.0,
    upwScale: 1.0,
    thermalScale: 1.0,
    packagingDemandScale: 0.8,
    targetCleanroom: 32,
    marketDemandWeight: 0.65,
    victoryEligible: false,
  },
  '14nm': {
    tier: '14nm',
    order: 1,
    label: '14nm FinFET',
    nickname: '3D Fin Chips',
    baseDefectDensity: 0.34,
    dieAreaCm2: 0.95,
    revenuePerUnitM: 2.9,
    powerScale: 1.15,
    upwScale: 1.15,
    thermalScale: 1.15,
    packagingDemandScale: 0.95,
    targetCleanroom: 44,
    marketDemandWeight: 0.85,
    victoryEligible: false,
  },
  '7nm': {
    tier: '7nm',
    order: 2,
    label: '7nm DUV+',
    nickname: 'Precision Chips',
    baseDefectDensity: 0.48,
    dieAreaCm2: 1.05,
    revenuePerUnitM: 4.0,
    powerScale: 1.32,
    upwScale: 1.3,
    thermalScale: 1.32,
    packagingDemandScale: 1.15,
    targetCleanroom: 58,
    marketDemandWeight: 1.05,
    victoryEligible: false,
  },
  '5nm': {
    tier: '5nm',
    order: 3,
    label: '5nm EUV',
    nickname: 'Laser-Etched Chips',
    baseDefectDensity: 0.64,
    dieAreaCm2: 1.12,
    revenuePerUnitM: 5.4,
    powerScale: 1.5,
    upwScale: 1.48,
    thermalScale: 1.5,
    packagingDemandScale: 1.35,
    targetCleanroom: 70,
    marketDemandWeight: 1.28,
    victoryEligible: false,
  },
  '3nm': {
    tier: '3nm',
    order: 4,
    label: '3nm GAA',
    nickname: 'Nanosheet Chips',
    baseDefectDensity: 0.82,
    dieAreaCm2: 1.2,
    revenuePerUnitM: 7.1,
    powerScale: 1.72,
    upwScale: 1.65,
    thermalScale: 1.72,
    packagingDemandScale: 1.55,
    targetCleanroom: 80,
    marketDemandWeight: 1.55,
    victoryEligible: false,
  },
  '2nm': {
    tier: '2nm',
    order: 5,
    label: '2nm Backside',
    nickname: 'Flagship AI Chips',
    baseDefectDensity: 1.02,
    dieAreaCm2: 1.28,
    revenuePerUnitM: 9.2,
    powerScale: 1.92,
    upwScale: 1.82,
    thermalScale: 1.95,
    packagingDemandScale: 1.75,
    targetCleanroom: 88,
    marketDemandWeight: 1.88,
    victoryEligible: true,
  },
  '1.4nm': {
    tier: '1.4nm',
    order: 6,
    label: '1.4nm High-NA',
    nickname: 'Angstrom Marvels',
    baseDefectDensity: 1.24,
    dieAreaCm2: 1.35,
    revenuePerUnitM: 12.2,
    powerScale: 2.15,
    upwScale: 2.0,
    thermalScale: 2.2,
    packagingDemandScale: 2.0,
    targetCleanroom: 94,
    marketDemandWeight: 2.25,
    victoryEligible: true,
  },
  '1.0nm': {
    tier: '1.0nm',
    order: 7,
    label: '1.0nm Photonic',
    nickname: 'Light-Speed Angstrom',
    baseDefectDensity: 1.38,
    dieAreaCm2: 1.4,
    revenuePerUnitM: 15.8,
    powerScale: 2.25,
    upwScale: 2.08,
    thermalScale: 2.28,
    packagingDemandScale: 2.2,
    targetCleanroom: 97,
    marketDemandWeight: 2.6,
    victoryEligible: true,
  },
  '0.7nm': {
    tier: '0.7nm',
    order: 8,
    label: '0.7nm Cryo-Quantum',
    nickname: 'Milli-Kelvin Qubits',
    baseDefectDensity: 1.54,
    dieAreaCm2: 1.45,
    revenuePerUnitM: 20.5,
    powerScale: 2.4,
    upwScale: 2.15,
    thermalScale: 2.55,
    packagingDemandScale: 2.45,
    targetCleanroom: 100,
    marketDemandWeight: 3.0,
    victoryEligible: true,
  },
};

export const NODE_ORDER: NodeTier[] = [
  '28nm',
  '14nm',
  '7nm',
  '5nm',
  '3nm',
  '2nm',
  '1.4nm',
  '1.0nm',
  '0.7nm',
];

export interface YieldInputs {
  node: NodeTier;
  cleanroomScore: number; // 0..100+
  thermalMarginRatio: number; // coolingCapacity / max(1, thermalLoad). >= 1.0 is safe
  upwAdequacyRatio: number; // upwSupply / max(1, upwDemand). >= 1.0 is safe
  powerAdequacyRatio: number; // powerSupply / max(1, powerDemand). >= 1.0 is safe
  metrologyCoverage: number; // 0..1.5 (inspection depth)
  talentSkill: number; // 0..100
  quartersOnNode: number; // learning curve maturity
  maturityRateMultiplier: number; // 1.0 default, 2.0 with AI metrology
  regionDefectMultiplier: number;
  techDefectMultiplier: number;
  eventDefectMultiplier: number;
  adjacencyYieldBonus: number; // 0..0.25 reduces defects
}

/**
 * Murphy-Poisson defect-density yield model:
 *   Y_murphy = ((1 - exp(-D * A)) / (D * A))^2
 * Blended gently with a Poisson tail to reflect clustered cleanroom excursions.
 * Strictly monotonic: lower defect density D_eff -> strictly higher yield.
 */
export function murphyPoissonYield(defectDensity: number, dieAreaCm2: number): number {
  const d = Math.max(0, Number.isFinite(defectDensity) ? defectDensity : 5);
  const a = Math.max(0.05, Number.isFinite(dieAreaCm2) ? dieAreaCm2 : 1);
  const x = d * a;
  if (x < 1e-6) return 0.985;
  const murphy = Math.pow((1 - Math.exp(-x)) / x, 2);
  const poisson = Math.exp(-x);
  // 80% Murphy (realistic spatial defect clustering) + 20% Poisson
  const combined = 0.8 * murphy + 0.2 * poisson;
  return Math.max(0.03, Math.min(0.985, combined));
}

export function computeYieldBreakdown(inputs: YieldInputs): YieldBreakdown {
  const spec = PROCESS_NODES[inputs.node];

  // 1. Cleanroom class factor (airborne particulate density)
  const cleanroomGap = spec.targetCleanroom - inputs.cleanroomScore;
  const cleanroomMult =
    cleanroomGap > 0
      ? 1 + cleanroomGap * 0.022
      : Math.max(0.62, 1 + cleanroomGap * 0.008);

  // 2. Thermal margin factor (overheating causes lens/wafer expansion)
  const thermalRatio = Math.max(0.1, inputs.thermalMarginRatio);
  const thermalMult =
    thermalRatio < 1.0
      ? 1 + Math.pow(1 - thermalRatio, 1.35) * 3.1
      : Math.max(0.84, 1 - Math.min(0.45, thermalRatio - 1) * 0.32);

  // 3. Ultra-Pure Water adequacy (rinse contamination scales with advanced node geometry)
  const upwRatio = Math.max(0.1, Number.isFinite(inputs.upwAdequacyRatio) ? inputs.upwAdequacyRatio : 0.1);
  const nodeRinseSensitivity = 1 + spec.order * 0.035;
  const upwMult =
    upwRatio < 1.0
      ? 1 + Math.pow(1 - upwRatio, 1.3) * 3.3 * nodeRinseSensitivity
      : Math.max(0.87, 1 - Math.min(0.35, upwRatio - 1) * 0.28);

  // 4. Power stability & peak-load brownout droop (transient micro-sags above 95% grid load)
  const powerRatio = Math.max(0.1, Number.isFinite(inputs.powerAdequacyRatio) ? inputs.powerAdequacyRatio : 0.1);
  const powerMult =
    powerRatio < 1.0
      ? 1.015 + Math.pow(1 - powerRatio, 1.25) * 2.85
      : powerRatio < 1.05
        ? 1 + Math.pow(1.05 - powerRatio, 1.2) * 0.48
        : powerRatio >= 1.18
          ? 0.985
          : 1.0;

  // 5. Metrology / Defect inspection coverage (strictly monotonic decrease in D)
  const met = Math.max(0, Math.min(2.0, inputs.metrologyCoverage));
  const metrologyMult = 1 / (1 + met * 0.58);

  // 6. Talent skill (50 is baseline 1.0; 100 cuts defects ~30%, 20 adds ~28%)
  const talent = Math.max(10, Math.min(100, inputs.talentSkill));
  const talentMult = Math.max(0.66, 1.32 - talent * 0.0064);

  // 7. Process learning curve maturity (up to 28% defect reduction over time on a node)
  const effectiveMaturityQtrs = Math.max(0, inputs.quartersOnNode) * Math.max(0.5, inputs.maturityRateMultiplier);
  const maturityMult = Math.max(0.72, 1 - Math.min(1, effectiveMaturityQtrs / 8) * 0.28);

  // 8. Spatial cleanroom adjacency bonus
  const adjacencyMult = Math.max(0.78, 1 - Math.max(0, Math.min(0.25, inputs.adjacencyYieldBonus)));

  const effectiveDefectDensity =
    spec.baseDefectDensity *
    cleanroomMult *
    thermalMult *
    upwMult *
    powerMult *
    metrologyMult *
    talentMult *
    maturityMult *
    adjacencyMult *
    Math.max(0.4, inputs.regionDefectMultiplier) *
    Math.max(0.35, inputs.techDefectMultiplier) *
    Math.max(0.5, inputs.eventDefectMultiplier);

  const yieldFrac = murphyPoissonYield(effectiveDefectDensity, spec.dieAreaCm2);
  const yieldPct = Math.round(yieldFrac * 1000) / 10; // 1 decimal place

  const factors: YieldFactorDetail[] = [
    {
      id: 'cleanroom',
      label: 'Cleanroom Purity',
      nickname: 'Dust Control',
      status: cleanroomMult <= 1.02 ? 'good' : cleanroomMult <= 1.3 ? 'warn' : 'critical',
      multiplier: Number(cleanroomMult.toFixed(2)),
      summary:
        cleanroomGap > 0
          ? `Score ${Math.round(inputs.cleanroomScore)} / ${spec.targetCleanroom} target — add Dust Zapper`
          : `Score ${Math.round(inputs.cleanroomScore)} exceeds ${spec.tier} cleanliness target`,
    },
    {
      id: 'thermal',
      label: 'Thermal Margin',
      nickname: 'Laser Cooling',
      status: thermalRatio >= 1.0 ? 'good' : thermalRatio >= 0.8 ? 'warn' : 'critical',
      multiplier: Number(thermalMult.toFixed(2)),
      summary:
        thermalRatio < 1.0
          ? `Overheating (${Math.round(thermalRatio * 100)}% cooling) — add Mega Fan`
          : `Stable (${Math.round(thermalRatio * 100)}% cooling headroom)`,
    },
    {
      id: 'upw',
      label: 'Ultra-Pure Water',
      nickname: 'Wafer Rinse',
      status: upwRatio >= 1.0 ? 'good' : upwRatio >= 0.8 ? 'warn' : 'critical',
      multiplier: Number(upwMult.toFixed(2)),
      summary:
        upwRatio < 1.0
          ? `Water shortage (${Math.round(upwRatio * 100)}%) — add Chip Spa`
          : `Abundant pure water (${Math.round(upwRatio * 100)}% capacity)`,
    },
    {
      id: 'metrology',
      label: 'Defect Inspection',
      nickname: 'Microscope Scans',
      status: met >= 0.55 ? 'good' : met >= 0.25 ? 'warn' : 'critical',
      multiplier: Number(metrologyMult.toFixed(2)),
      summary:
        met < 0.3
          ? 'Low in-line inspection — add Microscope Clinic'
          : `Catching early defects (${Math.round(met * 100)}% scan depth)`,
    },
    {
      id: 'talent',
      label: 'Engineer Skill',
      nickname: 'Team Mastery',
      status: talent >= 60 ? 'good' : talent >= 45 ? 'warn' : 'critical',
      multiplier: Number(talentMult.toFixed(2)),
      summary: `Skill ${Math.round(talent)}/100 — Engineer Villages raise mastery`,
    },
  ];

  if (powerRatio < 1.05) {
    factors.unshift({
      id: 'power',
      label: 'Grid Voltage Stability',
      nickname: 'Clean Power',
      status: powerRatio >= 0.92 ? 'warn' : 'critical',
      multiplier: Number(powerMult.toFixed(2)),
      summary:
        powerRatio < 1.0
          ? `Brownout droop (${Math.round(powerRatio * 100)}% MW) — add Power Heart`
          : `Peak-load micro-sag risk (${Math.round(powerRatio * 100)}% MW) — add BESS headroom`,
    });
  }

  return {
    yieldPct,
    effectiveDefectDensity: Number(effectiveDefectDensity.toFixed(3)),
    dieAreaCm2: spec.dieAreaCm2,
    baseDefectDensity: spec.baseDefectDensity,
    maturityBonus: Math.round((1 - maturityMult) * 100),
    factors,
  };
}
