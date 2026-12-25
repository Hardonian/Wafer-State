import type { NodeTier } from './types';

export type ComputeClassId =
  | 'datacenter_gpu'
  | 'ai_tensor_asic'
  | 'desktop_server_cpu'
  | 'mobile_soc'
  | 'defense_rad_hard'
  | 'orbital_space_node'
  | 'photonic_optical_switch'
  | 'neuromorphic_robotics'
  | 'cryo_quantum_core'
  | 'lunar_vacuum_tile';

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
  requiresTechId?: string;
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
  photonic_optical_switch: {
    id: 'photonic_optical_switch',
    name: 'Photonic Optical AI Fabric',
    nickname: 'Light-Speed Switch',
    defaultCodenamePrefix: 'Prism-OX',
    baseDieAreaMm2: 440,
    defaultMemory: 'hbm4_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 310,
    segmentCoolingEnvelopeW: 420,
    defaultClockGhz: 4.0,
    defaultCoreCount: 160,
    baseMsrpUsd: 34000,
    demandVolumeWeight: 1.05,
    marginMultiplier: 1.85,
    requiresTechId: 'frontier_copackaged_optics',
    summary: 'Co-packaged silicon-photonics waveguides replace copper interconnects for terabit optical AI clusters.',
    fabipediaId: 'exp1_copackaged_optics',
  },
  neuromorphic_robotics: {
    id: 'neuromorphic_robotics',
    name: 'Neuromorphic Robotics Brain',
    nickname: 'Spiking Edge Chip',
    defaultCodenamePrefix: 'Synap-R',
    baseDieAreaMm2: 145,
    defaultMemory: 'gddr_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 18,
    segmentCoolingEnvelopeW: 26,
    defaultClockGhz: 2.6,
    defaultCoreCount: 256,
    baseMsrpUsd: 890,
    demandVolumeWeight: 1.95,
    marginMultiplier: 1.42,
    requiresTechId: 'frontier_neuromorphic_spiking',
    summary: 'Event-driven spiking neural silicon powering autonomous humanoid robots, drones, and sovereign edge grids.',
    fabipediaId: 'exp1_neuromorphic_spiking',
  },
  cryo_quantum_core: {
    id: 'cryo_quantum_core',
    name: 'Cryo-Quantum Hybrid Core',
    nickname: 'Qubit Co-Processor',
    defaultCodenamePrefix: 'Kelvin-Q',
    baseDieAreaMm2: 390,
    defaultMemory: 'hbm4_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 185,
    segmentCoolingEnvelopeW: 240,
    defaultClockGhz: 5.2,
    defaultCoreCount: 512,
    baseMsrpUsd: 68000,
    demandVolumeWeight: 0.72,
    marginMultiplier: 2.15,
    requiresTechId: 'frontier_quantum_hybrid',
    summary: 'Cryo-CMOS control fabric paired with error-corrected superconducting qubits for quantum-classical datacenters.',
    fabipediaId: 'exp1_quantum_qubits',
  },
  lunar_vacuum_tile: {
    id: 'lunar_vacuum_tile',
    name: 'Cislunar Vacuum Compute Tile',
    nickname: 'Moon-Forged Array',
    defaultCodenamePrefix: 'Selene-V',
    baseDieAreaMm2: 490,
    defaultMemory: 'hbm4_class',
    defaultLayout: 'chiplet_3d',
    defaultTdpWatts: 260,
    segmentCoolingEnvelopeW: 340,
    defaultClockGhz: 3.8,
    defaultCoreCount: 192,
    baseMsrpUsd: 54000,
    demandVolumeWeight: 0.78,
    marginMultiplier: 2.05,
    requiresTechId: 'frontier_cislunar_foundry',
    summary: 'Hard-vacuum deposited regolith silicon engineered for lunar relay hubs and deep-space AI constellations.',
    fabipediaId: 'exp1_vacuum_deposition',
  },
};

export const COMPUTE_CLASS_LIST: ComputeClassSpec[] = Object.values(COMPUTE_CLASSES);

export function getEffectiveDieAreaCm2(
  dieAreaMm2: number,
  layout: PackagingLayout,
): number {
  const safeMm2 = Number.isFinite(dieAreaMm2) ? Math.max(40, Math.min(1000, dieAreaMm2)) : 260;
  // Chiplet 3D splits giant dies into smaller modular tiles, dramatically improving Murphy yield!
  const chipletFactor =
    layout === 'chiplet_3d' ? 0.58 : layout === 'interposer_2_5d' ? 0.78 : 1.0;
  return Math.max(0.25, (safeMm2 / 100) * chipletFactor);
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
  clockBoostPct?: number;
  clockGhz?: number;
  coreCount?: number;
  launchedQuarter: number;
}
