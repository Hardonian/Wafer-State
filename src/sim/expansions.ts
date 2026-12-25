import type { CampaignOrScenarioId } from '../data/campaigns';
import type { ComputeClassId } from './hardware';
import type { RegionId } from './types';

export interface ExpansionPackManifest {
  id: 'core_v1' | 'exp1_frontier_horizons';
  version: string;
  title: string;
  subtitle: string;
  eraBadge: string;
  description: string;
  enabledByDefault: boolean;
  lockedCore?: boolean;
  regionIds: RegionId[];
  actIds: CampaignOrScenarioId[];
  scenarioIds: CampaignOrScenarioId[];
  techIds: string[];
  computeClassIds: ComputeClassId[];
  fabipediaCount: number;
  highlights: string[];
}

export const EXPANSION_PACKS: ExpansionPackManifest[] = [
  {
    id: 'core_v1',
    version: '1.0.0',
    title: 'Wafer State: Core Megafab',
    subtitle: '28nm → 1.4nm High-NA · Acts I–III · 4 Founding Corridors',
    eraBadge: 'CORE EDITION',
    description:
      'The complete base semiconductor grand-strategy simulation: Murphy–Poisson yield physics, 11 living AI mega-corps, espionage, M&A, Trusted Foundry defense, Orbital AI, and 72 Fabipedia cards.',
    enabledByDefault: true,
    lockedCore: true,
    regionIds: ['pacific-island', 'desert-subsidy', 'northern-hydro', 'atlantic-corridor'],
    actIds: ['act_1_startup', 'act_2_shadow', 'act_3_orbital'],
    scenarioIds: [
      'scen_desert_drought',
      'scen_embargo_survival',
      'scen_gpu_challenger',
      'scen_audit_recovery',
      'scen_cozy_showcase',
    ],
    techIds: [],
    computeClassIds: [
      'datacenter_gpu',
      'ai_tensor_asic',
      'desktop_server_cpu',
      'mobile_soc',
      'defense_rad_hard',
      'orbital_space_node',
    ],
    fabipediaCount: 72,
    highlights: [
      '4 Founding Corridors & 10 coupled cleanroom structures',
      '3-Act Story Campaign + 5 Medal Challenge Scenarios',
      'Autonomous Rival AI, Macro Cycles, Die Binning & Shadow Diplomacy',
    ],
  },
  {
    id: 'exp1_frontier_horizons',
    version: '1.1.0',
    title: 'Expansion 1: Frontier Horizons',
    subtitle: 'Sub-1nm Photonics · Cryo-Quantum · Neuromorphic Robotics · Lunar Foundry',
    eraBadge: 'EXPANSION 1',
    description:
      'Breaks through the post-1.4nm wall with Acts IV & V, branching character story beats, 2 extreme Frontier Corridors, 2 sub-1nm process nodes, 8 Frontier tech nodes, 4 new compute classes, 4 Frontier mega-corps, and 20 new Fabipedia entries.',
    enabledByDefault: true,
    regionIds: ['alpine-quantum', 'lunar-ridge'],
    actIds: ['act_4_photonics', 'act_5_quantum_lunar'],
    scenarioIds: [
      'scen_photonic_wall',
      'scen_quantum_chill',
      'scen_robot_swarm',
      'scen_lunar_outpost',
    ],
    techIds: [
      'frontier_photonic_waveguides',
      'frontier_copackaged_optics',
      'frontier_neuromorphic_spiking',
      'frontier_autonomous_fab_bots',
      'frontier_dilution_cryo',
      'frontier_quantum_hybrid',
      'frontier_lunar_regolith',
      'frontier_cislunar_foundry',
    ],
    computeClassIds: [
      'photonic_optical_switch',
      'cryo_quantum_core',
      'neuromorphic_robotics',
      'lunar_vacuum_tile',
    ],
    fabipediaCount: 20,
    highlights: [
      'Acts IV & V + Branching Executive Story Transmissions across Acts I–V',
      '2 Frontier Regions: Alpine Quantum Valley & Lunar Helium Ridge',
      '1.0nm Photonic Angstrom & 0.7nm Cryo-Quantum Nodes + 5th Tech Branch',
      '4 New Compute Classes, +4 Frontier Mega-Corps, +4 Scenarios, +20 Fabipedia Cards',
    ],
  },
];

export const EXPANSION_BY_ID: Record<string, ExpansionPackManifest> = Object.fromEntries(
  EXPANSION_PACKS.map((p) => [p.id, p]),
);

export const DEFAULT_ENABLED_EXPANSIONS: string[] = EXPANSION_PACKS.filter(
  (p) => p.enabledByDefault,
).map((p) => p.id);

export function isExpansionEnabled(
  enabledExpansions: readonly string[] | undefined,
  packId: ExpansionPackManifest['id'],
): boolean {
  if (packId === 'core_v1') return true;
  if (!enabledExpansions) return true;
  return enabledExpansions.includes(packId);
}
