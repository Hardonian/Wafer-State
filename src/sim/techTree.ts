import type { NodeTier, TechBranch } from './types';

export interface TechNodeDefinition {
  id: string;
  branch: TechBranch;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  nickname: string;
  costRd: number;
  prerequisites: string[];
  summary: string;
  fabipediaId: string;
  unlocksNode?: NodeTier;
  effects: {
    defectMultiplier?: number; // <1 reduces defects
    powerSupplyMultiplier?: number;
    upwEfficiencyMultiplier?: number;
    coolingMultiplier?: number;
    packagingMultiplier?: number;
    cleanroomBonus?: number;
    talentBonus?: number;
    rdMultiplier?: number;
    tensionPerQuarterDelta?: number;
    instantCashM?: number;
    instantTensionDelta?: number;
    buildCostMultiplier?: number;
    marketShareCapBonus?: number;
    supplyEventMitigation?: number; // 0..0.6
    maturityRateBonus?: number;
  };
}

export const TECH_TREE: TechNodeDefinition[] = [
  // Branch 1: Lithography & Packaging (6 nodes)
  {
    id: 'node_14nm',
    branch: 'litho',
    tier: 1,
    name: '14nm FinFET Process',
    nickname: '3D Shark-Fin Gates',
    costRd: 28,
    prerequisites: [],
    summary: 'Unlocks 14nm wafer production with higher revenue per wafer and stronger smartphone/server demand.',
    fabipediaId: 'tech_finfet_gaa',
    unlocksNode: '14nm',
    effects: {},
  },
  {
    id: 'node_7nm',
    branch: 'litho',
    tier: 2,
    name: '7nm Multi-Patterning',
    nickname: 'Double-Pass Stencils',
    costRd: 44,
    prerequisites: ['node_14nm'],
    summary: 'Unlocks 7nm production, doubling die value while increasing precision and packaging needs.',
    fabipediaId: 'tech_euv_litho',
    unlocksNode: '7nm',
    effects: {},
  },
  {
    id: 'node_5nm',
    branch: 'litho',
    tier: 3,
    name: '5nm EUV Lithography',
    nickname: 'Tin-Droplet Light',
    costRd: 64,
    prerequisites: ['node_7nm'],
    summary: 'Unlocks 5nm Extreme Ultraviolet patterning for flagship AI & mobile silicon.',
    fabipediaId: 'tech_euv_litho',
    unlocksNode: '5nm',
    effects: {
      defectMultiplier: 0.96,
    },
  },
  {
    id: 'node_3nm',
    branch: 'litho',
    tier: 4,
    name: '3nm Gate-All-Around',
    nickname: 'Wrapped Nanosheets',
    costRd: 86,
    prerequisites: ['node_5nm'],
    summary: 'Unlocks 3nm GAA nanosheet transistors with top-tier margins and market share growth.',
    fabipediaId: 'tech_finfet_gaa',
    unlocksNode: '3nm',
    effects: {},
  },
  {
    id: 'node_2nm',
    branch: 'litho',
    tier: 5,
    name: '2nm Backside Power',
    nickname: 'Under-Floor Wiring',
    costRd: 112,
    prerequisites: ['node_3nm'],
    summary: 'Unlocks 2nm leading-edge production — eligible for Campaign Victory at >=75% yield & >=35% share!',
    fabipediaId: 'tech_backside_power',
    unlocksNode: '2nm',
    effects: {
      marketShareCapBonus: 8,
    },
  },
  {
    id: 'node_1_4nm',
    branch: 'litho',
    tier: 6,
    name: '1.4nm High-NA EUV',
    nickname: 'Angstrom Optics',
    costRd: 148,
    prerequisites: ['node_2nm', 'chiplet_3d'],
    summary: 'Unlocks pinnacle 1.4nm High-NA EUV + co-packaged optics for unmatched pricing power.',
    fabipediaId: 'tech_euv_litho',
    unlocksNode: '1.4nm',
    effects: {
      marketShareCapBonus: 14,
      defectMultiplier: 0.94,
    },
  },

  // Branch 2: Yield, Cooling & Physics (6 nodes)
  {
    id: 'ultrapure_reclaim',
    branch: 'physics',
    tier: 1,
    name: 'Closed-Loop UPW Reclaim',
    nickname: 'Zero-Waste Chip Spa',
    costRd: 24,
    prerequisites: [],
    summary: '+35% Ultra-Pure Water supply efficiency across the entire campus.',
    fabipediaId: 'tech_upw_water',
    effects: {
      upwEfficiencyMultiplier: 1.35,
    },
  },
  {
    id: 'iso1_airflow',
    branch: 'physics',
    tier: 2,
    name: 'ISO-1 Laminar Airflow',
    nickname: 'Vertical Wind Curtain',
    costRd: 36,
    prerequisites: ['ultrapure_reclaim'],
    summary: '+16 campus cleanroom score and -12% airborne particle defects.',
    fabipediaId: 'tech_cleanroom_iso',
    effects: {
      cleanroomBonus: 16,
      defectMultiplier: 0.88,
    },
  },
  {
    id: 'cryo_cooling',
    branch: 'physics',
    tier: 3,
    name: 'Direct-to-Die Liquid Cooling',
    nickname: 'Chilled Veins',
    costRd: 48,
    prerequisites: ['iso1_airflow'],
    summary: '+42% cooling capacity across all chillers, preventing thermal drift on advanced nodes.',
    fabipediaId: 'tech_thermal_drift',
    effects: {
      coolingMultiplier: 1.42,
    },
  },
  {
    id: 'euv_pellicles',
    branch: 'physics',
    tier: 4,
    name: 'Carbon Nanotube Pellicles',
    nickname: 'Micro-Dust Shield',
    costRd: 62,
    prerequisites: ['iso1_airflow'],
    summary: 'Ultra-thin mask shields cut baseline defect density by 18% on every wafer.',
    fabipediaId: 'tech_murphy_yield',
    effects: {
      defectMultiplier: 0.82,
    },
  },
  {
    id: 'ai_metrology',
    branch: 'physics',
    tier: 5,
    name: 'AI Wafer Defect Analytics',
    nickname: 'Smart Defect Radar',
    costRd: 78,
    prerequisites: ['euv_pellicles'],
    summary: '-16% defect density and 2x faster yield learning curve after jumping to a new node.',
    fabipediaId: 'tech_murphy_yield',
    effects: {
      defectMultiplier: 0.84,
      maturityRateBonus: 1.0,
    },
  },
  {
    id: 'chiplet_3d',
    branch: 'physics',
    tier: 6,
    name: 'Hybrid-Bond 3D Chiplets',
    nickname: 'Atomic Lego Blocks',
    costRd: 84,
    prerequisites: ['cryo_cooling'],
    summary: '+45% packaging throughput and -12% effective defect loss via smaller modular dies.',
    fabipediaId: 'tech_3d_packaging',
    effects: {
      packagingMultiplier: 1.45,
      defectMultiplier: 0.88,
    },
  },

  // Branch 3: Geopolitics & Supply (6 nodes)
  {
    id: 'regional_grants',
    branch: 'geo',
    tier: 1,
    name: 'Industrial Fab Subsidies',
    nickname: 'Government Boost',
    costRd: 22,
    prerequisites: [],
    summary: 'Immediate +$55M public co-investment grant and -12% construction costs.',
    fabipediaId: 'event_subsidy_acts',
    effects: {
      instantCashM: 55,
      buildCostMultiplier: 0.88,
    },
  },
  {
    id: 'dual_source_gases',
    branch: 'geo',
    tier: 2,
    name: 'Dual-Source Neon & Resists',
    nickname: 'Backup Supply Pantry',
    costRd: 36,
    prerequisites: ['regional_grants'],
    summary: 'Cuts supply-shock penalties by 40% and lowers tension drift by 0.6/quarter.',
    fabipediaId: 'event_supply_chokepoints',
    effects: {
      supplyEventMitigation: 0.4,
      tensionPerQuarterDelta: -0.6,
    },
  },
  {
    id: 'grid_microturbine',
    branch: 'geo',
    tier: 3,
    name: 'Dedicated Clean Microgrid',
    nickname: 'Private Power Plant',
    costRd: 46,
    prerequisites: ['dual_source_gases'],
    summary: '+35% power capacity and stronger insulation against regional brownouts.',
    fabipediaId: 'event_grid_stability',
    effects: {
      powerSupplyMultiplier: 1.35,
    },
  },
  {
    id: 'treaty_accord',
    branch: 'geo',
    tier: 4,
    name: 'Multilateral Silicon Accord',
    nickname: 'Peace & Chips Pact',
    costRd: 56,
    prerequisites: ['dual_source_gases'],
    summary: '-2.0 geopolitical tension per quarter and +6% market share ceiling.',
    fabipediaId: 'region_foundry_econ',
    effects: {
      tensionPerQuarterDelta: -2.0,
      marketShareCapBonus: 6,
    },
  },
  {
    id: 'talent_visas',
    branch: 'geo',
    tier: 5,
    name: 'Global Engineer Fellowship',
    nickname: 'Brain Magnet Visas',
    costRd: 66,
    prerequisites: ['treaty_accord'],
    summary: '+18 workforce talent skill and +22% campus-wide R&D output.',
    fabipediaId: 'bldg_talent_campus',
    effects: {
      talentBonus: 18,
      rdMultiplier: 1.22,
    },
  },
  {
    id: 'sovereign_alliance',
    branch: 'geo',
    tier: 6,
    name: 'Trusted Foundry Alliance',
    nickname: 'Embargo Shield',
    costRd: 82,
    prerequisites: ['treaty_accord', 'talent_visas'],
    summary: 'Immediate -18 tension, -1.5 tension/qtr, and +10% global market share appeal.',
    fabipediaId: 'region_atlantic_corridor',
    effects: {
      instantTensionDelta: -18,
      tensionPerQuarterDelta: -1.5,
      marketShareCapBonus: 10,
    },
  },

  // Branch 4: Space & Orbital Era (4 nodes)
  {
    id: 'space_leo_sat',
    branch: 'space',
    tier: 1,
    name: 'LEO Satellite Silicon',
    nickname: 'Orbit Chips',
    costRd: 42,
    prerequisites: ['node_14nm'],
    summary: 'Unlocks the Space Era, orbital telemetry (+8% R&D speed), LEO compute SKUs, and Launch Windows every 4 quarters.',
    fabipediaId: 'space_leo_constellations',
    effects: {
      marketShareCapBonus: 4,
      rdMultiplier: 1.08,
    },
  },
  {
    id: 'space_rad_hard_comms',
    branch: 'space',
    tier: 2,
    name: 'Rad-Hard Laser Comms',
    nickname: 'Space Wi-Fi',
    costRd: 58,
    prerequisites: ['space_leo_sat'],
    summary: '+14% Orbital Launch success probability, -6% radiation defects, -0.5 tension/qtr, and +4% share ceiling.',
    fabipediaId: 'space_cosmic_rays',
    effects: {
      defectMultiplier: 0.94,
      tensionPerQuarterDelta: -0.5,
      marketShareCapBonus: 4,
    },
  },
  {
    id: 'space_microgravity_crystals',
    branch: 'space',
    tier: 3,
    name: 'Microgravity Crystal Growth',
    nickname: 'Zero-G Ingots',
    costRd: 84,
    prerequisites: ['space_rad_hard_comms'],
    summary: 'Growing silicon boules in orbit removes gravity convection streaks: massive -22% defect density across all fabs!',
    fabipediaId: 'space_microgravity',
    effects: {
      defectMultiplier: 0.78,
    },
  },
  {
    id: 'space_orbital_datacenter',
    branch: 'space',
    tier: 4,
    name: 'Orbital AI Datacenter',
    nickname: 'Space Brain',
    costRd: 110,
    prerequisites: ['space_microgravity_crystals'],
    summary: 'Enables Orbital AI Core Launches — launch 2 Cores at >=72% yield to win Space Hegemony Victory!',
    fabipediaId: 'space_orbital_datacenter',
    effects: {
      marketShareCapBonus: 12,
    },
  },

  // Branch 5 (Expansion 1: Frontier Horizons — 8 nodes spanning Photonics, Neuromorphic, Cryo-Quantum & Lunar Foundry)
  {
    id: 'frontier_photonic_waveguides',
    branch: 'frontier',
    tier: 1,
    name: 'Silicon Photonics Waveguides',
    nickname: 'Light-Speed Wires',
    costRd: 120,
    prerequisites: ['node_2nm'],
    summary: 'Unlocks the 1.0nm Photonic Angstrom node, replacing copper bottlenecks with laser waveguides (+20% packaging, -8% defects).',
    fabipediaId: 'exp1_silicon_photonics',
    unlocksNode: '1.0nm',
    effects: {
      packagingMultiplier: 1.2,
      defectMultiplier: 0.92,
      marketShareCapBonus: 8,
    },
  },
  {
    id: 'frontier_copackaged_optics',
    branch: 'frontier',
    tier: 2,
    name: 'Co-Packaged Optical Switches',
    nickname: 'Terabit Laser Fabric',
    costRd: 132,
    prerequisites: ['frontier_photonic_waveguides'],
    summary: 'Unlocks the Photonic Optical Switch hardware class and cuts campus power losses (+14% power headroom, +10% share appeal).',
    fabipediaId: 'exp1_copackaged_optics',
    effects: {
      powerSupplyMultiplier: 1.14,
      marketShareCapBonus: 10,
    },
  },
  {
    id: 'frontier_neuromorphic_spiking',
    branch: 'frontier',
    tier: 2,
    name: 'Neuromorphic Spiking Arrays',
    nickname: 'Robot Edge Brains',
    costRd: 108,
    prerequisites: ['node_3nm', 'ai_metrology'],
    summary: 'Unlocks the Neuromorphic Robotics Brain SKU class; brain-inspired event silicon boosts R&D (+16%) and talent mastery (+8).',
    fabipediaId: 'exp1_neuromorphic_spiking',
    effects: {
      rdMultiplier: 1.16,
      talentBonus: 8,
    },
  },
  {
    id: 'frontier_autonomous_fab_bots',
    branch: 'frontier',
    tier: 3,
    name: 'Autonomous Cleanroom Robotics',
    nickname: 'Zero-Human Bays',
    costRd: 126,
    prerequisites: ['frontier_neuromorphic_spiking'],
    summary: 'Human-free robotic wafer handling adds +14 Cleanroom score, cuts particle defects -12%, and trims construction costs -12%.',
    fabipediaId: 'exp1_autonomous_fab_bots',
    effects: {
      cleanroomBonus: 14,
      defectMultiplier: 0.88,
      buildCostMultiplier: 0.88,
    },
  },
  {
    id: 'frontier_dilution_cryo',
    branch: 'frontier',
    tier: 4,
    name: 'Dilution Cryo-Fridge Loops',
    nickname: 'Milli-Kelvin Chillers',
    costRd: 158,
    prerequisites: ['frontier_photonic_waveguides', 'cryo_cooling'],
    summary: 'Unlocks the 0.7nm Cryo-Quantum process node with +45% campus cryogenic cooling capacity.',
    fabipediaId: 'exp1_dilution_cryo',
    unlocksNode: '0.7nm',
    effects: {
      coolingMultiplier: 1.45,
      defectMultiplier: 0.92,
    },
  },
  {
    id: 'frontier_quantum_hybrid',
    branch: 'frontier',
    tier: 5,
    name: 'Quantum-Classical Hybrid Qubits',
    nickname: 'Qubit Co-Processors',
    costRd: 175,
    prerequisites: ['frontier_dilution_cryo'],
    summary: 'Unlocks the Cryo-Quantum Hybrid Core hardware class with quantum error correction (-10% defects, +14% global share cap).',
    fabipediaId: 'exp1_quantum_qubits',
    effects: {
      defectMultiplier: 0.9,
      marketShareCapBonus: 14,
    },
  },
  {
    id: 'frontier_lunar_regolith',
    branch: 'frontier',
    tier: 5,
    name: 'Lunar Regolith Silicon Refining',
    nickname: 'Moon-Dust Ingots',
    costRd: 145,
    prerequisites: ['space_microgravity_crystals'],
    summary: 'Refines ultra-pure silicon straight from lunar oxide dust: +24% closed-loop UPW efficiency, -40% supply shocks, -1.2 tension/qtr.',
    fabipediaId: 'exp1_lunar_regolith',
    effects: {
      upwEfficiencyMultiplier: 1.24,
      supplyEventMitigation: 0.4,
      tensionPerQuarterDelta: -1.2,
    },
  },
  {
    id: 'frontier_cislunar_foundry',
    branch: 'frontier',
    tier: 6,
    name: 'Cislunar Vacuum Megafab',
    nickname: 'Deep-Space Foundry',
    costRd: 195,
    prerequisites: ['frontier_lunar_regolith', 'frontier_quantum_hybrid'],
    summary: 'Unlocks the Cislunar Vacuum Compute Tile hardware class and hard-vacuum wafer fabbing (-18% defects, +16% share ceiling).',
    fabipediaId: 'exp1_vacuum_deposition',
    effects: {
      defectMultiplier: 0.82,
      marketShareCapBonus: 16,
    },
  },
];

export const TECH_BY_ID: Record<string, TechNodeDefinition> = Object.fromEntries(
  TECH_TREE.map((t) => [t.id, t]),
);

export function canResearchTech(
  techId: string,
  unlockedTechs: readonly string[],
  rdPoints: number,
): { ok: boolean; reason?: string } {
  if (!Object.prototype.hasOwnProperty.call(TECH_BY_ID, techId)) {
    return { ok: false, reason: 'Unknown technology' };
  }
  const tech = TECH_BY_ID[techId]!;
  if (unlockedTechs.includes(techId)) return { ok: false, reason: 'Already researched' };
  const missing = tech.prerequisites.filter((p) => !unlockedTechs.includes(p));
  if (missing.length > 0) {
    const names = missing.map((m) => TECH_BY_ID[m]?.name ?? m).join(', ');
    return { ok: false, reason: `Requires: ${names}` };
  }
  if (rdPoints < tech.costRd) {
    return { ok: false, reason: `Needs ${tech.costRd} R&D (have ${Math.floor(rdPoints)})` };
  }
  return { ok: true };
}
