import type { DifficultyId, NodeTier, RegionId } from '../sim/types';

export type CampaignOrScenarioId =
  | 'act_1_startup'
  | 'act_2_shadow'
  | 'act_3_orbital'
  | 'act_4_photonics'
  | 'act_5_quantum_lunar'
  | 'scen_desert_drought'
  | 'scen_embargo_survival'
  | 'scen_gpu_challenger'
  | 'scen_audit_recovery'
  | 'scen_cozy_showcase'
  | 'scen_photonic_wall'
  | 'scen_quantum_chill'
  | 'scen_robot_swarm'
  | 'scen_lunar_outpost';

export interface MedalThresholds {
  bronzeScore: number;
  silverScore: number;
  goldScore: number;
}

export interface ScenarioGoalCheck {
  minNodeOrder?: number; // index in NODE_ORDER (0=28nm .. 6=1.4nm)
  minYieldPct?: number;
  minMarketShare?: number;
  minSkusLaunched?: number;
  maxAuditHeat?: number;
  maxTension?: number;
  minDefenseTier?: number;
  minOrbitalCoreLaunches?: number;
  minFabipediaUnlocked?: number;
}

export interface CampaignScenarioSpec {
  id: CampaignOrScenarioId;
  kind: 'story_act' | 'challenge_scenario';
  actNumber?: 1 | 2 | 3 | 4 | 5;
  expansionId?: 'core_v1' | 'exp1_frontier_horizons';
  title: string;
  subtitle: string;
  quartersLimit: number;
  regionId: RegionId;
  difficulty: DifficultyId;
  defaultSeedCode: string;
  briefing: string;
  objectivesSummary: string[];
  startingOverrides: {
    cashM?: number;
    rdPoints?: number;
    tension?: number;
    marketShare?: number;
    auditHeat?: number;
    activeNode?: NodeTier;
    unlockedTechs?: string[];
    defenseTier?: 0 | 1 | 2 | 3;
    macroPhase?: 'balanced_growth' | 'ai_surge' | 'inventory_glut' | 'defense_rearmament';
  };
  goal: ScenarioGoalCheck;
  medals: MedalThresholds;
  fabipediaId: string;
}

export const CAMPAIGN_ACTS: CampaignScenarioSpec[] = [
  {
    id: 'act_1_startup',
    kind: 'story_act',
    actNumber: 1,
    title: 'Act I: The Startup Cleanroom',
    subtitle: '28nm → 7nm survival, first flagship SKU & first supply shock',
    quartersLimit: 14,
    regionId: 'pacific-island',
    difficulty: 'standard',
    defaultSeedCode: 'ACT1-STARTUP-28',
    briefing:
      'Your venture-backed cleanroom just powered up its first 28nm Litho Bay. Prove Murphy–Poisson yield mastery, shrink to 7nm, and tape out a profitable silicon SKU before Series-C funding runs dry.',
    objectivesSummary: [
      'Reach 7nm process node or smaller within 14 quarters',
      'Hold ≥72% wafer yield and launch at least 2 SKUs',
      'Stay solvent above -$20M cash',
    ],
    startingOverrides: {
      cashM: 225,
      rdPoints: 34,
      tension: 18,
      macroPhase: 'smartphone_boom' as unknown as 'ai_surge',
    },
    goal: {
      minNodeOrder: 2, // 7nm
      minYieldPct: 72,
      minSkusLaunched: 2,
    },
    medals: { bronzeScore: 1100, silverScore: 1450, goldScore: 1850 },
    fabipediaId: 'm5_learning_curve',
  },
  {
    id: 'act_2_shadow',
    kind: 'story_act',
    actNumber: 2,
    title: 'Act II: The Strait & The Shadow War',
    subtitle: 'Sanctions, rival poaching, espionage heat & HBM choke',
    quartersLimit: 16,
    regionId: 'atlantic-corridor',
    difficulty: 'standard',
    defaultSeedCode: 'ACT2-SHADOW-07',
    briefing:
      'Your foundry is now a geopolitical flashpoint. Export hawks tighten licensing while rival mega-corps probe your cleanroom. Defend your scientists, navigate supply bottlenecks, and reach 3nm Gate-All-Around.',
    objectivesSummary: [
      'Advance from 7nm to 3nm GAA within 16 quarters',
      'Hold ≥74% yield & ≥24% market share',
      'Keep Geopolitical Tension strictly below 80',
    ],
    startingOverrides: {
      cashM: 290,
      rdPoints: 45,
      tension: 44,
      marketShare: 17,
      activeNode: '7nm',
      unlockedTechs: ['node_14nm', 'node_7nm', 'ultrapure_reclaim', 'iso1_airflow', 'regional_grants'],
      macroPhase: 'ai_surge',
    },
    goal: {
      minNodeOrder: 4, // 3nm
      minYieldPct: 74,
      minMarketShare: 24,
      maxTension: 80,
    },
    medals: { bronzeScore: 1600, silverScore: 2050, goldScore: 2550 },
    fabipediaId: 'm5_industrial_policy',
  },
  {
    id: 'act_3_orbital',
    kind: 'story_act',
    actNumber: 3,
    title: 'Act III: Orbital Dawn',
    subtitle: 'Trusted Foundry defense, hostile takeover & Space Compute triumph',
    quartersLimit: 16,
    regionId: 'northern-hydro',
    difficulty: 'standard',
    defaultSeedCode: 'ACT3-ORBITAL-14',
    briefing:
      'The final frontier of silicon. Qualify Trusted Foundry Tier 2, fend off corporate raiders, and clinch either 1.4nm High-NA leadership or Orbital AI Datacenter supremacy.',
    objectivesSummary: [
      'Reach Trusted Foundry Tier 2+ clearance',
      'Achieve 2nm/1.4nm at ≥75% yield OR launch 2 Orbital AI Cores',
      'Maintain ≥30% global share',
    ],
    startingOverrides: {
      cashM: 420,
      rdPoints: 95,
      tension: 34,
      marketShare: 25,
      activeNode: '3nm',
      defenseTier: 1,
      unlockedTechs: [
        'node_14nm',
        'node_7nm',
        'node_5nm',
        'node_3nm',
        'ultrapure_reclaim',
        'iso1_airflow',
        'cryo_cooling',
        'euv_pellicles',
        'space_leo_sat',
        'space_rad_hard_comms',
      ],
      macroPhase: 'defense_rearmament',
    },
    goal: {
      minNodeOrder: 5, // 2nm or 1.4nm (or Space victory wins automatically!)
      minYieldPct: 75,
      minMarketShare: 30,
      minDefenseTier: 2,
    },
    medals: { bronzeScore: 2200, silverScore: 2750, goldScore: 3300 },
    fabipediaId: 'space_orbital_datacenter',
  },
  {
    id: 'act_4_photonics',
    kind: 'story_act',
    actNumber: 4,
    expansionId: 'exp1_frontier_horizons',
    title: 'Act IV: The Angstrom & Photonics Shift',
    subtitle: 'Break the copper wall with 1.0nm Silicon Photonics & Neuromorphic Robotics',
    quartersLimit: 16,
    regionId: 'alpine-quantum',
    difficulty: 'standard',
    defaultSeedCode: 'ACT4-PHOTON-10',
    briefing:
      'Copper interconnects have hit an energy wall at 2nm. From your Alpine Quantum Valley enclave, pioneer 1.0nm Silicon Photonics waveguides, ship a Neuromorphic Robotics line, and outmaneuver optical patent cartels.',
    objectivesSummary: [
      'Unlock 1.0nm Photonic Angstrom node within 16 quarters',
      'Hold ≥76% wafer yield & ≥32% global market share',
      'Launch at least 3 total SKUs in your silicon lineup',
    ],
    startingOverrides: {
      cashM: 460,
      rdPoints: 125,
      tension: 26,
      marketShare: 26,
      activeNode: '2nm',
      unlockedTechs: [
        'node_14nm',
        'node_7nm',
        'node_5nm',
        'node_3nm',
        'node_2nm',
        'ultrapure_reclaim',
        'iso1_airflow',
        'cryo_cooling',
        'euv_pellicles',
        'ai_metrology',
        'chiplet_3d',
      ],
      macroPhase: 'ai_surge',
    },
    goal: {
      minNodeOrder: 7, // 1.0nm Photonic
      minYieldPct: 76,
      minMarketShare: 32,
      minSkusLaunched: 3,
    },
    medals: { bronzeScore: 2550, silverScore: 3100, goldScore: 3700 },
    fabipediaId: 'exp1_silicon_photonics',
  },
  {
    id: 'act_5_quantum_lunar',
    kind: 'story_act',
    actNumber: 5,
    expansionId: 'exp1_frontier_horizons',
    title: 'Act V: Cislunar Quantum Horizon',
    subtitle: '0.7nm Cryo-Quantum Hybrid silicon & hard-vacuum Lunar Megafab mastery',
    quartersLimit: 18,
    regionId: 'lunar-ridge',
    difficulty: 'standard',
    defaultSeedCode: 'ACT5-LUNAR-07',
    briefing:
      'On the perpetual solar ridge of Lunar Helium Ridge, hard vacuum slashes dust to near zero—yet water reclamation and solar storms test every system. Reach 0.7nm Cryo-Quantum and claim cislunar supremacy.',
    objectivesSummary: [
      'Unlock 0.7nm Cryo-Quantum node within 18 quarters',
      'Hold ≥76% wafer yield & ≥38% market share',
      'Keep Geopolitical Tension strictly below 82',
    ],
    startingOverrides: {
      cashM: 540,
      rdPoints: 165,
      tension: 34,
      marketShare: 30,
      activeNode: '1.4nm',
      defenseTier: 1,
      unlockedTechs: [
        'node_14nm',
        'node_7nm',
        'node_5nm',
        'node_3nm',
        'node_2nm',
        'node_1_4nm',
        'ultrapure_reclaim',
        'iso1_airflow',
        'cryo_cooling',
        'euv_pellicles',
        'ai_metrology',
        'chiplet_3d',
        'space_leo_sat',
        'space_rad_hard_comms',
        'space_microgravity_crystals',
        'frontier_photonic_waveguides',
      ],
      macroPhase: 'defense_rearmament',
    },
    goal: {
      minNodeOrder: 8, // 0.7nm Cryo-Quantum
      minYieldPct: 76,
      minMarketShare: 38,
      maxTension: 82,
    },
    medals: { bronzeScore: 2950, silverScore: 3550, goldScore: 4200 },
    fabipediaId: 'exp1_quantum_qubits',
  },
];

export const CHALLENGE_SCENARIOS: CampaignScenarioSpec[] = [
  {
    id: 'scen_desert_drought',
    kind: 'challenge_scenario',
    title: 'Desert Drought Crisis',
    subtitle: 'Conquer scorching heat & scarce aquifers in the Desert Subsidy Belt',
    quartersLimit: 16,
    regionId: 'desert-subsidy',
    difficulty: 'standard',
    defaultSeedCode: 'SCEN-DROUGHT-16',
    briefing:
      'Basin reservoirs are critically low and summer heatwaves stress every laser. Master closed-loop UPW reclamation and cryogenic cooling to hit 80% yield on 7nm.',
    objectivesSummary: ['Reach 7nm+ at ≥80% yield within 16 quarters', 'Hold ≥18% market share'],
    startingOverrides: { cashM: 280, rdPoints: 26, tension: 16 },
    goal: { minNodeOrder: 2, minYieldPct: 80, minMarketShare: 18 },
    medals: { bronzeScore: 1200, silverScore: 1550, goldScore: 1950 },
    fabipediaId: 'tech_upw_water',
  },
  {
    id: 'scen_embargo_survival',
    kind: 'challenge_scenario',
    title: 'Sudden Embargo Survival',
    subtitle: 'Start at Tension 72 on the brink of global export cutoff',
    quartersLimit: 14,
    regionId: 'pacific-island',
    difficulty: 'mogul',
    defaultSeedCode: 'SCEN-EMBARGO-72',
    briefing:
      'Emergency tariffs just slammed your export docks. De-escalate Geopolitical Tension below 45 using Trade Bridges, Treaties, and Ministerial favors without going bankrupt.',
    objectivesSummary: ['De-escalate Tension to ≤45 within 14 quarters', 'Maintain ≥72% wafer yield'],
    startingOverrides: { cashM: 240, rdPoints: 35, tension: 72, marketShare: 16 },
    goal: { maxTension: 45, minYieldPct: 72 },
    medals: { bronzeScore: 1050, silverScore: 1400, goldScore: 1800 },
    fabipediaId: 'm5_fx_tariffs',
  },
  {
    id: 'scen_gpu_challenger',
    kind: 'challenge_scenario',
    title: 'Bootstrapped GPU Challenger',
    subtitle: 'Lean $155M capital — tape out 2 AI GPU lines during an AI Surge',
    quartersLimit: 16,
    regionId: 'atlantic-corridor',
    difficulty: 'standard',
    defaultSeedCode: 'SCEN-GPU-155',
    briefing:
      'Cloud demand is booming, yet your startup treasury is razor-thin. Use smart 3D chiplet die-binning to turn scarce wafers into flagship AI GPUs.',
    objectivesSummary: ['Launch at least 3 total SKUs', 'Capture ≥22% market share at ≥74% yield'],
    startingOverrides: { cashM: 155, rdPoints: 40, tension: 12, macroPhase: 'ai_surge' },
    goal: { minSkusLaunched: 3, minMarketShare: 22, minYieldPct: 74 },
    medals: { bronzeScore: 1250, silverScore: 1650, goldScore: 2100 },
    fabipediaId: 'm4_gpu_binning',
  },
  {
    id: 'scen_audit_recovery',
    kind: 'challenge_scenario',
    title: 'Backroom Audit Recovery',
    subtitle: 'Clean up an inherited Audit Exposure of 74 before regulators strike',
    quartersLimit: 14,
    regionId: 'atlantic-corridor',
    difficulty: 'standard',
    defaultSeedCode: 'SCEN-AUDIT-74',
    briefing:
      'The previous CEO ran gray-market shell shipments and left Audit Heat blazing at 74. Vet executive loyalty, settle NDAs, and restore cleanroom reputation.',
    objectivesSummary: ['Bring Audit Heat down to ≤20 within 14 quarters', 'Reach ≥78% yield'],
    startingOverrides: { cashM: 260, rdPoints: 30, auditHeat: 74, tension: 38 },
    goal: { maxAuditHeat: 20, minYieldPct: 78 },
    medals: { bronzeScore: 1150, silverScore: 1500, goldScore: 1900 },
    fabipediaId: 'm4_whistleblower_audits',
  },
  {
    id: 'scen_cozy_showcase',
    kind: 'challenge_scenario',
    title: 'Zero-Incident Cozy Showcase',
    subtitle: 'Relaxed Northern Hydro tour — reach 86% yield & discover 16+ Fabipedia cards',
    quartersLimit: 14,
    regionId: 'northern-hydro',
    difficulty: 'cozy',
    defaultSeedCode: 'SCEN-COZY-86',
    briefing:
      'Take a stress-free tour of cleanroom engineering! Pair crisp hydro cooling with Dust Zappers and Microscope Clinics to hit 86% yield while growing your Fabipedia.',
    objectivesSummary: ['Reach ≥86% wafer yield', 'Discover at least 16 Fabipedia entries'],
    startingOverrides: { cashM: 320, rdPoints: 36, tension: 8 },
    goal: { minYieldPct: 86, minFabipediaUnlocked: 16 },
    medals: { bronzeScore: 1100, silverScore: 1450, goldScore: 1800 },
    fabipediaId: 'tech_murphy_yield',
  },
  {
    id: 'scen_photonic_wall',
    kind: 'challenge_scenario',
    expansionId: 'exp1_frontier_horizons',
    title: 'The Copper Wall',
    subtitle: 'Break terabit interconnect bottlenecks with 1.0nm Silicon Photonics',
    quartersLimit: 14,
    regionId: 'alpine-quantum',
    difficulty: 'standard',
    defaultSeedCode: 'SCEN-PHOTON-10',
    briefing:
      'Hyperscalers are rejecting power-hungry copper AI clusters. Sprint from 2nm to 1.0nm Silicon Photonics Waveguides while holding ≥78% cleanroom yield.',
    objectivesSummary: ['Reach 1.0nm Photonic node within 14 quarters', 'Hold ≥78% yield & ≥28% share'],
    startingOverrides: {
      cashM: 380,
      rdPoints: 110,
      tension: 18,
      marketShare: 22,
      activeNode: '2nm',
      unlockedTechs: ['node_14nm', 'node_7nm', 'node_5nm', 'node_3nm', 'node_2nm', 'ultrapure_reclaim', 'iso1_airflow', 'cryo_cooling'],
      macroPhase: 'ai_surge',
    },
    goal: { minNodeOrder: 7, minYieldPct: 78, minMarketShare: 28 },
    medals: { bronzeScore: 2100, silverScore: 2600, goldScore: 3150 },
    fabipediaId: 'exp1_copackaged_optics',
  },
  {
    id: 'scen_quantum_chill',
    kind: 'challenge_scenario',
    expansionId: 'exp1_frontier_horizons',
    title: 'Milli-Kelvin Race',
    subtitle: 'Achieve 0.7nm Cryo-Quantum yield mastery in Alpine Quantum Valley',
    quartersLimit: 16,
    regionId: 'alpine-quantum',
    difficulty: 'mogul',
    defaultSeedCode: 'SCEN-CRYO-07',
    briefing:
      'Dilution refrigerators and superconducting qubits tolerate zero thermal drift. Out-cool the world to reach 0.7nm Cryo-Quantum on Mogul margins.',
    objectivesSummary: ['Unlock 0.7nm Cryo-Quantum within 16 quarters', 'Hold ≥76% yield & Tension ≤70'],
    startingOverrides: {
      cashM: 430,
      rdPoints: 145,
      tension: 24,
      marketShare: 25,
      activeNode: '1.4nm',
      unlockedTechs: ['node_14nm', 'node_7nm', 'node_5nm', 'node_3nm', 'node_2nm', 'node_1_4nm', 'ultrapure_reclaim', 'iso1_airflow', 'cryo_cooling', 'chiplet_3d', 'frontier_photonic_waveguides'],
    },
    goal: { minNodeOrder: 8, minYieldPct: 76, maxTension: 70 },
    medals: { bronzeScore: 2400, silverScore: 2950, goldScore: 3500 },
    fabipediaId: 'exp1_dilution_cryo',
  },
  {
    id: 'scen_robot_swarm',
    kind: 'challenge_scenario',
    expansionId: 'exp1_frontier_horizons',
    title: 'Autonomous Fleet Boom',
    subtitle: 'Power sovereign robotics fleets with Neuromorphic Spiking silicon',
    quartersLimit: 14,
    regionId: 'pacific-island',
    difficulty: 'standard',
    defaultSeedCode: 'SCEN-NEURO-14',
    briefing:
      'Global manufacturing is shifting to autonomous humanoid and drone fleets. Unlock Neuromorphic Spiking Arrays and ship 3+ SKUs with ≥78% yield.',
    objectivesSummary: ['Launch at least 3 total SKUs', 'Hold ≥78% yield & ≥28% share within 14 quarters'],
    startingOverrides: {
      cashM: 340,
      rdPoints: 115,
      tension: 20,
      marketShare: 20,
      activeNode: '3nm',
      unlockedTechs: ['node_14nm', 'node_7nm', 'node_5nm', 'node_3nm', 'ultrapure_reclaim', 'iso1_airflow', 'euv_pellicles', 'ai_metrology'],
      macroPhase: 'ai_surge',
    },
    goal: { minSkusLaunched: 3, minYieldPct: 78, minMarketShare: 28 },
    medals: { bronzeScore: 1900, silverScore: 2400, goldScore: 2950 },
    fabipediaId: 'exp1_neuromorphic_spiking',
  },
  {
    id: 'scen_lunar_outpost',
    kind: 'challenge_scenario',
    expansionId: 'exp1_frontier_horizons',
    title: 'First Lunar Cleanroom',
    subtitle: 'Conquer closed-loop water scarcity on Lunar Helium Ridge',
    quartersLimit: 16,
    regionId: 'lunar-ridge',
    difficulty: 'standard',
    defaultSeedCode: 'SCEN-LUNAR-16',
    briefing:
      'Lunar vacuum makes dust almost disappear, but every drop of Ultra-Pure Water must be recycled. Scale your cislunar megafab to 2nm+ and ≥32% share.',
    objectivesSummary: ['Reach 2nm+ at ≥80% yield on Lunar Helium Ridge', 'Capture ≥32% market share'],
    startingOverrides: {
      cashM: 350,
      rdPoints: 90,
      tension: 22,
      marketShare: 18,
      activeNode: '5nm',
      unlockedTechs: ['node_14nm', 'node_7nm', 'node_5nm', 'ultrapure_reclaim', 'space_leo_sat'],
    },
    goal: { minNodeOrder: 5, minYieldPct: 80, minMarketShare: 32 },
    medals: { bronzeScore: 2000, silverScore: 2500, goldScore: 3050 },
    fabipediaId: 'exp1_lunar_ridge',
  },
];

export const ALL_SCENARIOS: CampaignScenarioSpec[] = [
  ...CAMPAIGN_ACTS,
  ...CHALLENGE_SCENARIOS,
];

export const SCENARIO_BY_ID: Record<string, CampaignScenarioSpec> = Object.fromEntries(
  ALL_SCENARIOS.map((s) => [s.id, s]),
);
