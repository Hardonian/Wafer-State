import type { DifficultyId, NodeTier, RegionId } from '../sim/types';

export type CampaignOrScenarioId =
  | 'act_1_startup'
  | 'act_2_shadow'
  | 'act_3_orbital'
  | 'scen_desert_drought'
  | 'scen_embargo_survival'
  | 'scen_gpu_challenger'
  | 'scen_audit_recovery'
  | 'scen_cozy_showcase';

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
  actNumber?: 1 | 2 | 3;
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
];

export const ALL_SCENARIOS: CampaignScenarioSpec[] = [
  ...CAMPAIGN_ACTS,
  ...CHALLENGE_SCENARIOS,
];

export const SCENARIO_BY_ID: Record<string, CampaignScenarioSpec> = Object.fromEntries(
  ALL_SCENARIOS.map((s) => [s.id, s]),
);
