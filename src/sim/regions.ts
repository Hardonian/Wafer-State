import type { RegionId } from './types';

export interface RegionDefinition {
  id: RegionId;
  name: string;
  tagline: string;
  shortBlurb: string;
  recommendedFirstRun?: boolean;
  fabipediaId: string;
  palette: {
    ground: string;
    apron: string;
    accent: string;
    badgeBg: string;
    badgeText: string;
  };
  startingCashM: number;
  startingGrantText: string;
  startingRd: number;
  startingTension: number;
  startingMarketShare: number;
  startingTalent: number;
  modifiers: {
    powerMultiplier: number;
    upwMultiplier: number;
    coolingMultiplier: number;
    buildCostMultiplier: number;
    upkeepMultiplier: number;
    rdMultiplier: number;
    tensionGrowthPerQuarter: number;
    defectDensityMultiplier: number; // <1 means cleaner ecosystem
    marketAccessBonus: number;
  };
  strengths: string[];
  hazards: string[];
}

export const REGIONS: Record<RegionId, RegionDefinition> = {
  'pacific-island': {
    id: 'pacific-island',
    name: 'Pacific Island Hub',
    tagline: 'Fast R&D cluster & high-yield veteran workforce',
    shortBlurb:
      'Seasoned engineers and nearby suppliers speed up research and chip yield, while earthquakes, typhoons, and trade tensions require steady reserves.',
    fabipediaId: 'region_pacific_island',
    palette: {
      ground: '#d9ecea',
      apron: '#e8f1f2',
      accent: '#0d9488',
      badgeBg: '#ccfbf1',
      badgeText: '#115e59',
    },
    startingCashM: 195,
    startingGrantText: '$195M Seed Capital + Veteran Talent Pool',
    startingRd: 28,
    startingTension: 24,
    startingMarketShare: 11,
    startingTalent: 64,
    modifiers: {
      powerMultiplier: 0.96,
      upwMultiplier: 1.0,
      coolingMultiplier: 0.95,
      buildCostMultiplier: 0.96,
      upkeepMultiplier: 1.0,
      rdMultiplier: 1.16,
      tensionGrowthPerQuarter: 1.3,
      defectDensityMultiplier: 0.91,
      marketAccessBonus: 1.08,
    },
    strengths: [
      '+16% R&D speed & -9% baseline defect density',
      'High starting talent (64) & 11% market share',
      '+8% global buyer access & -4% build cost',
    ],
    hazards: [
      'Faster geopolitical tension drift (+1.3/qtr)',
      '-4% grid power, -5% cooling & quake/typhoon risk',
    ],
  },
  'desert-subsidy': {
    id: 'desert-subsidy',
    name: 'Desert Subsidy Belt',
    tagline: 'Big upfront grants & abundant solar megawatts',
    shortBlurb:
      'Public construction grants and desert solar power let you expand fast, but scarce groundwater and summer heat demand extra water plants and chillers.',
    fabipediaId: 'region_desert_subsidy',
    palette: {
      ground: '#f3e5d0',
      apron: '#f7efe3',
      accent: '#d97706',
      badgeBg: '#fef3c7',
      badgeText: '#92400e',
    },
    startingCashM: 265,
    startingGrantText: '$265M Public Fab Grant + Solar Grid',
    startingRd: 16,
    startingTension: 14,
    startingMarketShare: 7,
    startingTalent: 48,
    modifiers: {
      powerMultiplier: 1.25,
      upwMultiplier: 0.81,
      coolingMultiplier: 0.82,
      buildCostMultiplier: 0.88,
      upkeepMultiplier: 0.96,
      rdMultiplier: 1.0,
      tensionGrowthPerQuarter: 0.75,
      defectDensityMultiplier: 1.03,
      marketAccessBonus: 1.05,
    },
    strengths: [
      '$265M starting cash, -12% build cost & -4% upkeep',
      '+25% solar-backed power output (MW)',
      'Calm starting tension (14) & +0.75/qtr drift',
    ],
    hazards: [
      '-19% UPW water output (ML/day) & drought risk',
      '-18% cooling efficiency & +3% dust defects',
    ],
  },
  'northern-hydro': {
    id: 'northern-hydro',
    name: 'Northern Hydro Grid',
    tagline: 'Cold-air cooling, glacial water & clean hydro power',
    shortBlurb:
      'Arctic air, clean meltwater, and steady hydro dams give every utility extra headroom—invest early in engineer academies and R&D labs to catch up.',
    fabipediaId: 'region_northern_hydro',
    palette: {
      ground: '#dce8f5',
      apron: '#ebf2fa',
      accent: '#2563eb',
      badgeBg: '#dbeafe',
      badgeText: '#1e40af',
    },
    startingCashM: 224,
    startingGrantText: '$224M Green Industry Fund + Hydro Grid',
    startingRd: 20,
    startingTension: 14,
    startingMarketShare: 8,
    startingTalent: 48,
    modifiers: {
      powerMultiplier: 1.16,
      upwMultiplier: 1.18,
      coolingMultiplier: 1.2,
      buildCostMultiplier: 1.05,
      upkeepMultiplier: 0.97,
      rdMultiplier: 0.94,
      tensionGrowthPerQuarter: 0.85,
      defectDensityMultiplier: 0.98,
      marketAccessBonus: 0.96,
    },
    strengths: [
      '+20% cooling capacity & +18% UPW output (ML/day)',
      '+16% hydro power (MW) & -3% facility upkeep',
      'Clean glacial water (-2% defects) & low drought risk',
    ],
    hazards: [
      'Smaller starting talent (48) & -4% buyer access',
      '+5% construction cost & -6% R&D speed',
    ],
  },
  'atlantic-corridor': {
    id: 'atlantic-corridor',
    name: 'Atlantic Treaty Corridor',
    tagline: 'Calm trade diplomacy & balanced utilities',
    shortBlurb:
      'Backed by multi-nation trade accords and university partners, the Atlantic Corridor keeps diplomacy calm and buyers loyal while charging higher operating costs.',
    recommendedFirstRun: true,
    fabipediaId: 'region_atlantic_corridor',
    palette: {
      ground: '#e2e5f1',
      apron: '#eff1f7',
      accent: '#4f46e5',
      badgeBg: '#e0e7ff',
      badgeText: '#3730a3',
    },
    startingCashM: 225,
    startingGrantText: '$225M Treaty Innovation Bond + Low Tension',
    startingRd: 24,
    startingTension: 8,
    startingMarketShare: 9,
    startingTalent: 56,
    modifiers: {
      powerMultiplier: 1.02,
      upwMultiplier: 1.05,
      coolingMultiplier: 1.05,
      buildCostMultiplier: 1.08,
      upkeepMultiplier: 1.12,
      rdMultiplier: 1.08,
      tensionGrowthPerQuarter: 0.45,
      defectDensityMultiplier: 0.98,
      marketAccessBonus: 1.15,
    },
    strengths: [
      'Calmest tension (8 start, +0.45/qtr drift)',
      '+15% global buyer access & +8% R&D speed',
      '+5% UPW & cooling with +2% grid power',
    ],
    hazards: [
      '+12% quarterly upkeep & +8% construction cost',
      'Demands steady profit margins during node shrinks',
    ],
  },
  'alpine-quantum': {
    id: 'alpine-quantum',
    name: 'Alpine Quantum Valley',
    tagline: 'Glacial cryo-cooling & photonics research enclave',
    shortBlurb:
      'High-altitude meltwater aquifers and elite university physics labs supercharge sub-1nm Photonics and Cryo-Quantum R&D, balanced by steep mountain construction costs.',
    fabipediaId: 'exp1_alpine_quantum',
    palette: {
      ground: '#dbeafe',
      apron: '#eff6ff',
      accent: '#0284c7',
      badgeBg: '#e0f2fe',
      badgeText: '#075985',
    },
    startingCashM: 225,
    startingGrantText: '$225M Alpine Cryo-Physics Consortium',
    startingRd: 30,
    startingTension: 10,
    startingMarketShare: 8,
    startingTalent: 62,
    modifiers: {
      powerMultiplier: 1.12,
      upwMultiplier: 1.14,
      coolingMultiplier: 1.28,
      buildCostMultiplier: 1.14,
      upkeepMultiplier: 1.06,
      rdMultiplier: 1.16,
      tensionGrowthPerQuarter: 0.55,
      defectDensityMultiplier: 0.9,
      marketAccessBonus: 1.04,
    },
    strengths: [
      '+28% cryogenic cooling & -10% baseline defect density',
      '+16% R&D speed from Alpine physics fellowships',
      'Ultra-low tension drift (+0.55/qtr)',
    ],
    hazards: [
      '+14% alpine tunnel & cleanroom construction costs',
      'Steeper specialized cryo-engineer payroll (+6% upkeep)',
    ],
  },
  'lunar-ridge': {
    id: 'lunar-ridge',
    name: 'Lunar Helium Ridge',
    tagline: 'Hard-vacuum zero-dust foundry on the cislunar frontier',
    shortBlurb:
      'Near-perfect hard vacuum and perpetual solar ridge peaks slash airborne defects by 22%, but scarce closed-loop water and orbital freight costs demand razor-sharp engineering.',
    fabipediaId: 'exp1_lunar_ridge',
    palette: {
      ground: '#cbd5e1',
      apron: '#e2e8f0',
      accent: '#7c3aed',
      badgeBg: '#ede9fe',
      badgeText: '#5b21b6',
    },
    startingCashM: 255,
    startingGrantText: '$255M Cislunar Charter + Vacuum Array',
    startingRd: 34,
    startingTension: 22,
    startingMarketShare: 9,
    startingTalent: 60,
    modifiers: {
      powerMultiplier: 1.24,
      upwMultiplier: 0.74,
      coolingMultiplier: 1.05,
      buildCostMultiplier: 1.16,
      upkeepMultiplier: 1.08,
      rdMultiplier: 1.15,
      tensionGrowthPerQuarter: 1.1,
      defectDensityMultiplier: 0.78,
      marketAccessBonus: 1.1,
    },
    strengths: [
      'Hard-vacuum cleanroom cuts defect density by -22%!',
      '+24% continuous solar ridge power & +15% R&D',
      'Premium orbital & quantum buyer margins (+10% market access)',
    ],
    hazards: [
      '-26% UPW water yield — closed-loop reclamation is vital',
      '+16% cislunar construction cost & heightened treaty scramble',
    ],
  },
};

/** Original 4 Founding Corridors (preserved for 10,080-game core balance benchmark) */
export const REGION_LIST: RegionDefinition[] = [
  REGIONS['pacific-island'],
  REGIONS['desert-subsidy'],
  REGIONS['northern-hydro'],
  REGIONS['atlantic-corridor'],
];

/** Expansion 1: Frontier Horizons Corridors */
export const EXPANSION_REGION_LIST: RegionDefinition[] = [
  REGIONS['alpine-quantum'],
  REGIONS['lunar-ridge'],
];

/** Complete 6-Region Roster (Core + Frontier Horizons) */
export const ALL_REGION_LIST: RegionDefinition[] = [
  ...REGION_LIST,
  ...EXPANSION_REGION_LIST,
];
