import type { NodeTier } from './types';

export type ComputeClassId =
  | 'datacenter_gpu'
  | 'ai_tensor_asic'
  | 'desktop_server_cpu'
  | 'mobile_soc'
  | 'defense_rad_hard'
  | 'orbital_space_node';

export type PackagingLayout = 'monolithic' | 'interposer_2_5d' | 'chiplet_3d';
export type MemoryTier = 'gddr_class' | 'hbm3e_class' | 'hbm4_class';

export interface ComputeClassSpec {
  id: ComputeClassId;
  name: string;
  nickname: string;
  defaultCodenamePrefix: string;
  baseDieAreaMm2: number;
  defaultMemory: MemoryTier;
  defaultLayout: PackagingLayout;
  defaultTdpWatts: number;
  segmentCoolingEnvelopeW: number; // Real-world cooling ceiling for buyer devices (laptop/server/sat)
  defaultClockGhz: number;
  defaultCoreCount: number;
  baseMsrpUsd: number;
  demandVolumeWeight: number;
  marginMultiplier: number;
  requiresDefenseTier?: number;
  requiresSpaceTech?: boolean;
  summary: string;
  fabipediaId: string;
}

export const COMPUTE_CLASSES: Record<ComputeClassId, ComputeClassSpec> = {
  datacenter_gpu: {
    id: 'datacenter_gpu',
    name: 'Datacenter AI GPU',
    nickname: 'AI Super-Engine',
    defaultCodenamePrefix: 'Helios-GX',
    baseDieAreaMm2: 680,
    defaultMemory: 'hbm3e_class',
    defaultLayout: 'interposer_2_5d',
    defaultTdpWatts: 620,
    segmentCoolingEnvelopeW: 650,
    defaultClockGhz: 2.4,
    defaultCoreCount: 128,
    baseMsrpUsd: 24000,
    demandVolumeWeight: 1.0,
    marginMultiplier: 1.48,
    summary: 'Giant high-margin training & inference flagship paired with HBM stacks. Huge die area challenges Murphy yield!',
    fabipediaId: 'm4_gpu_binning',
  },
  ai_tensor_asic: {
    id: 'ai_tensor_asic',
    name: 'Custom AI Tensor Accelerator',
    nickname: 'Cloud Matrix Core',
    defaultCodenamePrefix: 'Vortex-TP',
    baseDieAreaMm2: 520,
    defaultMemory: 'hbm3e_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 460,
    segmentCoolingEnvelopeW: 520,
    defaultClockGhz: 2.2,
    defaultCoreCount: 96,
    baseMsrpUsd: 16500,
    demandVolumeWeight: 1.15,
    marginMultiplier: 1.32,
    summary: 'High-efficiency matrix engine sought by hyperscaler clouds on long-term volume contracts.',
    fabipediaId: 'm4_gpu_binning',
  },
  desktop_server_cpu: {
    id: 'desktop_server_cpu',
    name: 'Desktop & Server CPU',
    nickname: 'Workhorse Brain',
    defaultCodenamePrefix: 'Kodiak-CX',
    baseDieAreaMm2: 260,
    defaultMemory: 'gddr_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 175,
    segmentCoolingEnvelopeW: 210,
    defaultClockGhz: 4.8,
    defaultCoreCount: 32,
    baseMsrpUsd: 680,
    demandVolumeWeight: 1.4,
    marginMultiplier: 1.08,
    summary: 'Balanced general-purpose compute chiplets with forgiving yield and dependable quarter-to-quarter demand.',
    fabipediaId: 'm4_sku_lifecycle',
  },
  mobile_soc: {
    id: 'mobile_soc',
    name: 'Consumer / Mobile SoC',
    nickname: 'Pocket Rocket',
    defaultCodenamePrefix: 'Zephyr-M',
    baseDieAreaMm2: 115,
    defaultMemory: 'gddr_class',
    defaultLayout: 'monolithic',
    defaultTdpWatts: 12,
    segmentCoolingEnvelopeW: 16,
    defaultClockGhz: 3.4,
    defaultCoreCount: 12,
    baseMsrpUsd: 145,
    demandVolumeWeight: 2.1,
    marginMultiplier: 0.96,
    summary: 'Tiny ultra-low-power die with super-high wafer yield and massive global unit volume. Pushing clock/TDP throttles thin phones!',
    fabipediaId: 'm4_sku_lifecycle',
  },
  defense_rad_hard: {
    id: 'defense_rad_hard',
    name: 'Defense Rad-Hard Processor',
    nickname: 'Armored Avionics Chip',
    defaultCodenamePrefix: 'Bastion-RH',
    baseDieAreaMm2: 190,
    defaultMemory: 'gddr_class',
    defaultLayout: 'monolithic',
    defaultTdpWatts: 42,
    segmentCoolingEnvelopeW: 55,
    defaultClockGhz: 2.8,
    defaultCoreCount: 16,
    baseMsrpUsd: 9500,
    demandVolumeWeight: 0.72,
    marginMultiplier: 1.55,
    requiresDefenseTier: 1,
    summary: 'Radiation-hardened aerospace silicon requiring Trusted Foundry clearance. Immune to consumer price swings.',
    fabipediaId: 'defense_rad_hard',
  },
  orbital_space_node: {
    id: 'orbital_space_node',
    name: 'Orbital Space Compute Node',
    nickname: 'Starlight Server',
    defaultCodenamePrefix: 'Apogee-OS',
    baseDieAreaMm2: 340,
    defaultMemory: 'hbm4_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 210,
    segmentCoolingEnvelopeW: 250,
    defaultClockGhz: 3.0,
    defaultCoreCount: 64,
    baseMsrpUsd: 38000,
    demandVolumeWeight: 0.65,
    marginMultiplier: 1.75,
    requiresSpaceTech: true,
    summary: 'Vacuum-cooled, cosmic-ray-hardened orbital compute tile built for LEO constellations & space datacenters.',
    fabipediaId: 'space_orbital_datacenter',
  },
};

export const COMPUTE_CLASS_LIST: ComputeClassSpec[] = Object.values(COMPUTE_CLASSES);

export function getEffectiveDieAreaCm2(
  dieAreaMm2: number,
  layout: PackagingLayout,
): number {
  // Chiplet 3D splits giant dies into smaller modular tiles, dramatically improving Murphy yield!
  const chipletFactor =
    layout === 'chiplet_3d' ? 0.58 : layout === 'interposer_2_5d' ? 0.78 : 1.0;
  return Math.max(0.25, (dieAreaMm2 / 100) * chipletFactor);
}

export function getMemoryCostAndPerfBonus(memory: MemoryTier): {
  costFactor: number;
  hypeBonus: number;
  hbmRequired: boolean;
} {
  if (memory === 'hbm4_class') return { costFactor: 1.32, hypeBonus: 18, hbmRequired: true };
  if (memory === 'hbm3e_class') return { costFactor: 1.16, hypeBonus: 10, hbmRequired: true };
  return { costFactor: 1.0, hypeBonus: 0, hbmRequired: false };
}

export interface SiliconArchitecture {
  id: string;
  codename: string;
  computeClass: ComputeClassId;
  nodeTier: NodeTier;
  dieAreaMm2: number;
  layout: PackagingLayout;
  memoryTier: MemoryTier;
  tdpWatts: number;
  clockGhz?: number;
  coreCount?: number;
  launchedQuarter: number;
}
