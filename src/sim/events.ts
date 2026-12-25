import type { GameEvent } from './types';

/**
 * 14 geopolitical, environmental, supply-chain, and market events.
 * Every event offers 2 distinct choices with immediate + delayed/ongoing consequences.
 */
export const GAME_EVENTS: GameEvent[] = [
  {
    id: 'seismic_tremor',
    title: '6.4-Magnitude Seismic Tremor',
    category: 'hazard',
    fabipediaId: 'event_seismic_fabs',
    minQuarter: 2,
    description:
      'A sharp tremor rattles the cleanroom floor. Automated seismic scrams paused lithography tracks to protect multi-million-dollar mirrors.',
    regionWeights: {
      'pacific-island': 2.2,
      'desert-subsidy': 0.25,
      'northern-hydro': 0.35,
      'atlantic-corridor': 0.45,
    },
    choices: [
      {
        id: 'recalibrate_lasers',
        label: 'Full Optical Re-Calibration (-$34M)',
        description: 'Bring in laser metrology teams immediately to restore nanometer alignment.',
        immediateText: '-$34M cash, +4 R&D seismic resilience insight',
        delayedText: 'Minor 1-quarter defect bump (+10% D0)',
        immediate: { cashM: -34, rd: 4 },
        ongoing: {
          label: 'Post-Quake Alignment Check',
          durationQuarters: 1,
          modifiers: { defectMultiplier: 1.1 },
        },
      },
      {
        id: 'fast_restart',
        label: 'Fast Restart Without Full Re-Zero',
        description: 'Conserve cash and resume wafer runs quickly, risking misaligned layers.',
        immediateText: 'No cash spent',
        delayedText: '+34% defects for 2 quarters until drift settles',
        immediate: {},
        ongoing: {
          label: 'Optical Drift Aftershock',
          durationQuarters: 2,
          modifiers: { defectMultiplier: 1.34 },
        },
      },
    ],
  },
  {
    id: 'super_typhoon',
    title: 'Category-5 Coastal Super-Typhoon',
    category: 'hazard',
    fabipediaId: 'event_grid_stability',
    minQuarter: 4,
    description:
      'Gale-force winds threaten regional substations and port logistics. Freight flights carrying specialty chemicals are grounded.',
    regionWeights: {
      'pacific-island': 2.0,
      'desert-subsidy': 0.2,
      'northern-hydro': 0.5,
      'atlantic-corridor': 1.1,
    },
    choices: [
      {
        id: 'storm_hardening',
        label: 'Deploy Storm Microgrid & Air-Freight (-$30M)',
        description: 'Keep cleanrooms pressurized and fly in backup wafers/chemicals.',
        immediateText: '-$30M cash, -2 tension (reliable partner)',
        delayedText: 'Shielded: +5% revenue next quarter from rival delays',
        immediate: { cashM: -30, tension: -2 },
        ongoing: {
          label: 'Storm-Hardened Reliability Premium',
          durationQuarters: 2,
          delayQuarters: 1,
          modifiers: { revenueMultiplier: 1.08 },
        },
      },
      {
        id: 'ride_out_storm',
        label: 'Throttle Fab Output Through the Storm',
        description: 'Conserve cash and shelter staff while grid lines recover.',
        immediateText: 'No cash spent',
        delayedText: '-22% power capacity for 2 quarters',
        immediate: {},
        ongoing: {
          label: 'Storm Grid Repair',
          durationQuarters: 2,
          modifiers: { powerSupplyMultiplier: 0.78 },
        },
      },
    ],
  },
  {
    id: 'regional_drought',
    title: 'Historic Basin Drought & Rationing',
    category: 'hazard',
    fabipediaId: 'tech_upw_water',
    minQuarter: 3,
    description:
      'Reservoirs hit 30-year lows. Municipal water boards demand an immediate cut to industrial water intake unless you fund reclamation.',
    regionWeights: {
      'pacific-island': 1.0,
      'desert-subsidy': 2.4,
      'northern-hydro': 0.25,
      'atlantic-corridor': 0.65,
    },
    choices: [
      {
        id: 'emergency_reclaim',
        label: 'Install Rapid Water-Reclaim Skids (-$32M)',
        description: 'Keep Ultra-Pure Water flowing and earn civic goodwill.',
        immediateText: '-$32M cash, -4 tension',
        delayedText: '+12% UPW supply for 4 quarters once skids come online next quarter',
        immediate: { cashM: -32, tension: -4 },
        ongoing: {
          label: 'Mobile Reclaim Skids',
          durationQuarters: 4,
          delayQuarters: 1,
          modifiers: { upwSupplyMultiplier: 1.12 },
        },
      },
      {
        id: 'accept_rationing',
        label: 'Accept 26% Municipal Water Cap',
        description: 'Avoid capex and share basin savings with nearby towns.',
        immediateText: '-5 tension',
        delayedText: '-26% UPW supply for 2 quarters',
        immediate: { tension: -5 },
        ongoing: {
          label: 'Basin Water Rationing',
          durationQuarters: 2,
          modifiers: { upwSupplyMultiplier: 0.74 },
        },
      },
    ],
  },
  {
    id: 'export_sanctions',
    title: 'Dual-Use Export Licensing Tightening',
    category: 'geopolitics',
    fabipediaId: 'event_supply_chokepoints',
    minQuarter: 4,
    description:
      'Trade ministries propose stricter export screening on sub-7nm AI accelerators, creating paperwork bottlenecks for international buyers.',
    regionWeights: {
      'pacific-island': 1.5,
      'desert-subsidy': 1.1,
      'northern-hydro': 0.95,
      'atlantic-corridor': 0.9,
    },
    choices: [
      {
        id: 'full_compliance',
        label: 'Adopt Transparent Traceability Audit (-$24M)',
        description: 'Reassure regulators and lower diplomatic heat across trading blocs.',
        immediateText: '-$24M cash, -10 tension',
        delayedText: 'Calm exports: -1 tension/qtr for 3 quarters',
        immediate: { cashM: -24, tension: -10 },
        ongoing: {
          label: 'Trusted Export Clearance',
          durationQuarters: 3,
          modifiers: { tensionPerQuarter: -1.0 },
        },
      },
      {
        id: 'grey_routing',
        label: 'Expand Third-Country Packaging Hubs',
        description: 'Capture lucrative urgent shipments before rules lock in.',
        immediateText: '+$46M cash, +13 tension',
        delayedText: 'Heightened scrutiny: +2 tension/qtr for 2 quarters',
        immediate: { cashM: 46, tension: 13 },
        ongoing: {
          label: 'Customs Scrutiny',
          durationQuarters: 2,
          delayQuarters: 1,
          modifiers: { tensionPerQuarter: 2.0 },
        },
      },
    ],
  },
  {
    id: 'rare_earth_embargo',
    title: 'Ultra-Pure Neon & Rare-Earth Embargo',
    category: 'supply',
    fabipediaId: 'event_supply_chokepoints',
    minQuarter: 5,
    description:
      'Geopolitical friction halts shipments of lithography-grade neon gas and specialty fluorinated solvents through a key maritime strait.',
    regionWeights: {
      'pacific-island': 1.4,
      'desert-subsidy': 1.1,
      'northern-hydro': 1.0,
      'atlantic-corridor': 0.95,
    },
    choices: [
      {
        id: 'spot_reserve_buy',
        label: 'Buy Strategic Spot Reserves (-$42M)',
        description: 'Lock in certified pure gases to protect wafer yields (cheaper with Dual-Source tech).',
        immediateText: '-$42M cash (reduced if Dual-Source unlocked)',
        delayedText: 'Clean wafers preserved, +4 R&D gas recycling know-how',
        immediate: { cashM: -42, rd: 4 },
      },
      {
        id: 'recycle_lower_grade',
        label: 'Stretch Lower-Purity Reserve Tanks',
        description: 'Save cash now, but trace impurities raise defect rates temporarily.',
        immediateText: '+4 tension',
        delayedText: '+30% defect density for 2 quarters',
        immediate: { tension: 4 },
        ongoing: {
          label: 'Impure Litho Gas Blend',
          durationQuarters: 2,
          modifiers: { defectMultiplier: 1.3 },
        },
      },
    ],
  },
  {
    id: 'talent_poaching',
    title: 'Rival Foundry Talent Poaching Wave',
    category: 'market',
    fabipediaId: 'bldg_talent_campus',
    minQuarter: 3,
    description:
      'A well-funded competitor is offering aggressive signing bonuses to recruit your senior process integration and yield engineers.',
    regionWeights: {
      'pacific-island': 1.4,
      'desert-subsidy': 1.15,
      'northern-hydro': 1.15,
      'atlantic-corridor': 1.25,
    },
    choices: [
      {
        id: 'retention_equity',
        label: 'Launch Engineer Retention & Lab Bonus (-$28M)',
        description: 'Reward core teams and keep process know-how inside your cleanrooms.',
        immediateText: '-$28M cash, +10 R&D',
        delayedText: '+16% R&D speed for 3 quarters',
        immediate: { cashM: -28, rd: 10 },
        ongoing: {
          label: 'Motivated Engineering Core',
          durationQuarters: 3,
          modifiers: { rdMultiplier: 1.16 },
        },
      },
      {
        id: 'hold_payroll',
        label: 'Hold Payroll Discipline',
        description: 'Protect cashflow while training junior replacements.',
        immediateText: 'No cash spent',
        delayedText: '-18% R&D speed & +14% defects for 2 quarters',
        immediate: {},
        ongoing: {
          label: 'Senior Engineer Attrition',
          durationQuarters: 2,
          modifiers: { rdMultiplier: 0.82, defectMultiplier: 1.14 },
        },
      },
    ],
  },
  {
    id: 'ai_rush_order',
    title: 'Hyperscaler AI Accelerator Rush Order',
    category: 'market',
    fabipediaId: 'region_foundry_econ',
    minQuarter: 3,
    description:
      'Two global cloud architects need emergency high-density wafers ahead of a flagship model launch and will pay a steep expedite premium.',
    regionWeights: {
      'pacific-island': 1.25,
      'desert-subsidy': 1.15,
      'northern-hydro': 1.0,
      'atlantic-corridor': 1.25,
    },
    choices: [
      {
        id: 'accept_rush',
        label: 'Run Weekend Overdrive Shifts',
        description: 'Bank big revenue and steal market share, though hot tools run closer to thermal limits.',
        immediateText: '+$58M cash, +2.8% market share',
        delayedText: '-14% cooling margin & +12% defects next quarter',
        immediate: { cashM: 58, marketShare: 2.8 },
        ongoing: {
          label: 'Overdrive Tool Fatigue',
          durationQuarters: 2,
          modifiers: { coolingMultiplier: 0.86, defectMultiplier: 1.12 },
        },
      },
      {
        id: 'steady_roadmap',
        label: 'Prioritize Precision Yield & R&D',
        description: 'Deliver standard allocation and devote spare tool hours to process tuning.',
        immediateText: '+12 R&D, +0.8% share',
        delayedText: '-10% defect rate for 2 quarters',
        immediate: { rd: 12, marketShare: 0.8 },
        ongoing: {
          label: 'Disciplined Yield Tuning',
          durationQuarters: 2,
          modifiers: { defectMultiplier: 0.9 },
        },
      },
    ],
  },
  {
    id: 'grid_brownout',
    title: 'Regional Power Grid Summer Brownout',
    category: 'hazard',
    fabipediaId: 'event_grid_stability',
    minQuarter: 4,
    description:
      'A heat dome strains regional transmission lines. Even a 40-millisecond voltage sag can ruin thousands of wafers mid-exposure.',
    regionWeights: {
      'pacific-island': 1.15,
      'desert-subsidy': 1.65,
      'northern-hydro': 0.35,
      'atlantic-corridor': 0.85,
    },
    choices: [
      {
        id: 'backup_bess',
        label: 'Fire Backup Turbines & Battery Buffers (-$28M)',
        description: 'Hold rock-steady voltage across every lithography bay.',
        immediateText: '-$28M cash',
        delayedText: 'Zero brownout damage; +10% power stability for 2 quarters',
        immediate: { cashM: -28 },
        ongoing: {
          label: 'Active Grid Stabilization',
          durationQuarters: 2,
          modifiers: { powerSupplyMultiplier: 1.1 },
        },
      },
      {
        id: 'shed_load',
        label: 'Accept Utility Load-Shedding Schedule',
        description: 'Save money now, running on reduced megawatts for 2 quarters.',
        immediateText: 'No cash spent',
        delayedText: '-24% power capacity for 2 quarters',
        immediate: {},
        ongoing: {
          label: 'Utility Load Shedding',
          durationQuarters: 2,
          modifiers: { powerSupplyMultiplier: 0.76 },
        },
      },
    ],
  },
  {
    id: 'chips_grant',
    title: 'National Silicon Resilience Grant',
    category: 'geopolitics',
    fabipediaId: 'event_subsidy_acts',
    minQuarter: 2,
    description:
      'Lawmakers pass a bipartisan semiconductor manufacturing incentive package offering either direct factory cash or open research funding.',
    regionWeights: {
      'pacific-island': 1.0,
      'desert-subsidy': 1.5,
      'northern-hydro': 1.1,
      'atlantic-corridor': 1.35,
    },
    choices: [
      {
        id: 'direct_capex_grant',
        label: 'Claim Direct Megafab Capex Tranche',
        description: 'Immediate cash infusion to build fabs faster, with mild foreign trade friction.',
        immediateText: '+$72M cash, +5 tension',
        delayedText: '-10% build cost for 3 quarters',
        immediate: { cashM: 72, tension: 5 },
        ongoing: {
          label: 'Capex Tax Credit Window',
          durationQuarters: 3,
          modifiers: { buildCostMultiplier: 0.9 },
        },
      },
      {
        id: 'consortium_rd_grant',
        label: 'Co-Fund Open Lithography Consortium',
        description: 'Smaller cash check, huge R&D jump, and warm diplomatic goodwill.',
        immediateText: '+$32M cash, +22 R&D, -5 tension',
        delayedText: '+12% R&D speed for 2 quarters',
        immediate: { cashM: 32, rd: 22, tension: -5 },
        ongoing: {
          label: 'Consortium Research Boost',
          durationQuarters: 2,
          modifiers: { rdMultiplier: 1.12 },
        },
      },
    ],
  },
  {
    id: 'optics_delay',
    title: 'Precision Mirror & Optics Delay',
    category: 'supply',
    fabipediaId: 'tech_euv_litho',
    minQuarter: 5,
    description:
      'Atomically flat multi-layer mirrors require months of polishing. A calibration setback delays your next-generation optical assembly.',
    regionWeights: {
      'pacific-island': 1.0,
      'desert-subsidy': 1.15,
      'northern-hydro': 1.15,
      'atlantic-corridor': 0.85,
    },
    choices: [
      {
        id: 'cofund_polishing',
        label: 'Co-Fund Parallel Metrology Line (-$34M)',
        description: 'Accelerate mirror qualification and unlock optical R&D insights.',
        immediateText: '-$34M cash, +18 R&D',
        delayedText: '-8% defect density starting next quarter for 3 quarters',
        immediate: { cashM: -34, rd: 18 },
        ongoing: {
          label: 'Precision-Polished Optics',
          durationQuarters: 3,
          delayQuarters: 1,
          modifiers: { defectMultiplier: 0.92 },
        },
      },
      {
        id: 'wait_standard_slot',
        label: 'Wait for Standard Delivery Queue',
        description: 'Preserve capital while accepting slower R&D momentum.',
        immediateText: 'No cash spent',
        delayedText: '-18% R&D speed for 2 quarters',
        immediate: {},
        ongoing: {
          label: 'Optics Queue Delay',
          durationQuarters: 2,
          modifiers: { rdMultiplier: 0.82 },
        },
      },
    ],
  },
  {
    id: 'rival_breakthrough',
    title: 'Rival Foundry Announces Node Breakthrough',
    category: 'market',
    fabipediaId: 'tech_finfet_gaa',
    minQuarter: 6,
    description:
      'A rival foundry claims early tape-outs on a denser transistor architecture, enticing flagship smartphone and AI buyers.',
    regionWeights: {
      'pacific-island': 1.15,
      'desert-subsidy': 1.1,
      'northern-hydro': 1.1,
      'atlantic-corridor': 1.1,
    },
    choices: [
      {
        id: 'counter_architecture_sprint',
        label: 'Fund Counter-Architecture Sprint (-$36M)',
        description: 'Reassure flagship customers with aggressive co-design and R&D.',
        immediateText: '-$36M cash, +20 R&D, +1.5% share',
        delayedText: 'Customer confidence held',
        immediate: { cashM: -36, rd: 20, marketShare: 1.5 },
      },
      {
        id: 'compete_on_yield_price',
        label: 'Undercut on Proven Yield & Reliability',
        description: 'Keep cash high and win cost-sensitive customers, conceding a slice of prestige share.',
        immediateText: '+$26M cash, -2.2% market share',
        delayedText: '+10% revenue margin for 2 quarters on mature volume',
        immediate: { cashM: 26, marketShare: -2.2 },
        ongoing: {
          label: 'High-Volume Value Contracts',
          durationQuarters: 2,
          modifiers: { revenueMultiplier: 1.1 },
        },
      },
    ],
  },
  {
    id: 'photoresist_shortage',
    title: 'Ultra-Pure Photoresist Chemical Pinch',
    category: 'supply',
    fabipediaId: 'event_cleanroom_control',
    minQuarter: 6,
    description:
      'A chemical synthesis plant outage squeezes global supplies of light-sensitive photoresist polymer used to print nanoscale patterns.',
    regionWeights: {
      'pacific-island': 1.2,
      'desert-subsidy': 1.1,
      'northern-hydro': 1.0,
      'atlantic-corridor': 1.0,
    },
    choices: [
      {
        id: 'qualify_second_vendor',
        label: 'Fast-Track Second Chemical Vendor (-$30M)',
        description: 'Qualify an alternative formula to stabilize production long-term.',
        immediateText: '-$30M cash, +8 R&D',
        delayedText: '-6% defects starting next quarter for 3 quarters',
        immediate: { cashM: -30, rd: 8 },
        ongoing: {
          label: 'Dual-Qualified Photoresist',
          durationQuarters: 3,
          delayQuarters: 1,
          modifiers: { defectMultiplier: 0.94 },
        },
      },
      {
        id: 'thin_coat_recipe',
        label: 'Switch to Thin-Coat Conservation Recipe',
        description: 'Stretch inventory without spending cash, risking slightly higher edge defects.',
        immediateText: 'No cash spent',
        delayedText: '+20% defects for 2 quarters',
        immediate: {},
        ongoing: {
          label: 'Thin-Coat Resist Recipe',
          durationQuarters: 2,
          modifiers: { defectMultiplier: 1.2 },
        },
      },
    ],
  },
  {
    id: 'cleanroom_excursion',
    title: 'Sub-Micron Cleanroom Particle Excursion',
    category: 'hazard',
    fabipediaId: 'event_cleanroom_control',
    minQuarter: 5,
    description:
      'E-beam metrology spots a microscopic copper-flake pattern on test wafers traced to a worn air-handling seal.',
    regionWeights: {
      'pacific-island': 1.0,
      'desert-subsidy': 1.35,
      'northern-hydro': 0.7,
      'atlantic-corridor': 0.95,
    },
    choices: [
      {
        id: 'deep_scrub',
        label: 'Full Cleanroom Purge & Seal Swap (-$26M)',
        description: 'Eliminate the contamination root cause immediately.',
        immediateText: '-$26M cash, +6 R&D',
        delayedText: '-8% defects for 2 quarters from spotless ducts',
        immediate: { cashM: -26, rd: 6 },
        ongoing: {
          label: 'Fresh HEPA Seal Purge',
          durationQuarters: 2,
          modifiers: { defectMultiplier: 0.92 },
        },
      },
      {
        id: 'patch_during_maintenance',
        label: 'Patch During Next Scheduled Window',
        description: 'Keep wafers moving now while living with higher scrap briefly.',
        immediateText: 'No cash spent',
        delayedText: '+25% defects for 2 quarters',
        immediate: {},
        ongoing: {
          label: 'Pending Duct Seal Repair',
          durationQuarters: 2,
          modifiers: { defectMultiplier: 1.25 },
        },
      },
    ],
  },
  {
    id: 'diplomatic_summit',
    title: 'Global Semiconductor Trade Accord Summit',
    category: 'geopolitics',
    fabipediaId: 'region_atlantic_corridor',
    minQuarter: 4,
    description:
      'Allied trade delegations invite your foundry to co-sign a transparent supply-chain charter promising open standards and safety auditing.',
    regionWeights: {
      'pacific-island': 1.1,
      'desert-subsidy': 1.0,
      'northern-hydro': 1.05,
      'atlantic-corridor': 1.45,
    },
    choices: [
      {
        id: 'sign_open_charter',
        label: 'Co-Sign Open Silicon Charter (-$18M)',
        description: 'Host delegation audits to slash geopolitical tension and boost global trust.',
        immediateText: '-$18M cash, -14 tension, +1.8% market share',
        delayedText: '-1.5 tension/qtr for 3 quarters',
        immediate: { cashM: -18, tension: -14, marketShare: 1.8 },
        ongoing: {
          label: 'Open Silicon Charter Goodwill',
          durationQuarters: 3,
          modifiers: { tensionPerQuarter: -1.5 },
        },
      },
      {
        id: 'protect_trade_secrets',
        label: 'Keep Proprietary Telemetry Private',
        description: 'Safeguard proprietary R&D recipes and pocket summit consulting fees.',
        immediateText: '+$24M cash, +10 R&D, +5 tension',
        immediate: { cashM: 24, rd: 10, tension: 5 },
      },
    ],
  },
];

export const EVENT_BY_ID: Record<string, GameEvent> = Object.fromEntries(
  GAME_EVENTS.map((e) => [e.id, e]),
);

/**
 * Computes a dynamic 3rd "Imperial Leverage" choice when the player holds matching Tech,
 * Trade Minister favor (>=25 Leverage), Defense Clearance, or active Counter-Intel Honeytrap.
 */
export function getConditionalEventChoice(
  event: GameEvent,
  state: {
    unlockedTechs: readonly string[];
    honeytrapQuarters: number;
    defenseTier: number;
    characters: readonly { archetype: string; name: string; leverage: number }[];
  },
): import('./types').EventChoice | null {
  const minister = state.characters.find(
    (c) => c.archetype === 'Trade Minister' && c.leverage >= 25,
  );

  if (
    (event.category === 'supply' || event.id === 'rare_earth_embargo') &&
    state.unlockedTechs.includes('dual_source_gases')
  ) {
    return {
      id: `lev_dual_${event.id}`,
      label: 'Activate Dual-Source Strategic Reserve',
      description: 'Bypass the squeeze cleanly using your pre-qualified backup chemical pipeline.',
      conditionBadge: 'TECH: DUAL-SOURCE',
      immediateText: '-$8M logistics fee, +6 R&D, -2 Tension',
      delayedText: 'Zero defect spike!',
      immediate: { cashM: -8, rd: 6, tension: -2 },
    };
  }

  if (event.category === 'geopolitics' && minister) {
    return {
      id: `lev_minister_${event.id}`,
      label: `Invoke ${minister.name}'s Diplomatic Backchannel`,
      description: 'Cash political capital with your allied Trade Minister for a favorable diplomatic carve-out.',
      conditionBadge: `FAVOR: ${minister.name.toUpperCase()}`,
      immediateText: '-12 Tension, +1.5% Market Share, $0 Cash',
      delayedText: 'Shielded trade corridor for 2 quarters',
      immediate: { tension: -12, marketShare: 1.5 },
      ongoing: {
        label: 'Ministerial Carve-Out',
        durationQuarters: 2,
        modifiers: { tensionPerQuarter: -1.0 },
      },
    };
  }

  if (event.category === 'hazard' && state.unlockedTechs.includes('grid_microturbine')) {
    return {
      id: `lev_microgrid_${event.id}`,
      label: 'Island Campus onto Dedicated Clean Microgrid',
      description: 'Keep every lithography scanner rock-steady off-grid while rivals pause.',
      conditionBadge: 'TECH: CLEAN MICROGRID',
      immediateText: '-$6M switching cost, +1.4% Share',
      delayedText: '+8% reliability revenue bonus next quarter',
      immediate: { cashM: -6, marketShare: 1.4 },
      ongoing: {
        label: 'Off-Grid Reliability Premium',
        durationQuarters: 2,
        modifiers: { revenueMultiplier: 1.08 },
      },
    };
  }

  if (event.category === 'market' && state.honeytrapQuarters > 0) {
    return {
      id: `lev_honeytrap_${event.id}`,
      label: 'Deploy Counter-Intel Telemetry Advantage',
      description: 'Leverage your active Honeytrap intelligence to out-position rival bids cleanly.',
      conditionBadge: 'ACTIVE: HONEYTRAP',
      immediateText: '+$28M margin, +10 R&D, +1.8% Share',
      immediate: { cashM: 28, rd: 10, marketShare: 1.8 },
    };
  }

  return null;
}

export function getCrisisCounterHint(eventId: string): string {
  switch (eventId) {
    case 'super_typhoon':
    case 'grid_brownout':
      return 'Add a Power Heart or hold $30M cash reserve.';
    case 'regional_drought':
      return 'Add a Chip Spa or research Closed-Loop UPW Reclaim.';
    case 'seismic_tremor':
    case 'cleanroom_excursion':
      return 'Hold $30M cash for rapid laser re-calibration.';
    case 'export_sanctions':
    case 'diplomatic_summit':
      return 'Build a Trade Bridge or build leverage with a Trade Minister.';
    case 'rare_earth_embargo':
    case 'photoresist_shortage':
    case 'optics_delay':
      return 'Stockpile materials or research Dual-Source Neon & Resists.';
    default:
      return 'Maintain healthy cash & cooling headroom.';
  }
}
