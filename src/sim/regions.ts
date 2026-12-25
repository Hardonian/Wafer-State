import type { RegionId } from './types';

export interface RegionDefinition {
  id: RegionId;
  name: string;
  tagline: string;
  shortBlurb: string;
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
    tagline: 'Dense talent cluster & precision supply web',
    shortBlurb:
      'World-class semiconductor engineers and tight supplier proximity speed up R&D and yield ramps, while earthquakes, typhoons, and regional tensions demand resilient buffers.',
    fabipediaId: 'region_pacific_island',
    palette: {
      ground: '#d9ecea',
      apron: '#e8f1f2',
      accent: '#0d9488',
      badgeBg: '#ccfbf1',
      badgeText: '#115e59',
    },
    startingCashM: 195,
    startingGrantText: '$195M Seed Capital + High-Skill Talent Pool',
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
      '+18% R&D speed from dense supplier network',
      '-10% baseline defect rate & high starting talent',
      'Strong starting market share (11%)',
    ],
    hazards: [
      'Higher quake & typhoon event risk',
      'Elevated geopolitical tension drift (+1.25/qtr)',
    ],
  },
  'desert-subsidy': {
    id: 'desert-subsidy',
    name: 'Desert Subsidy Belt',
    tagline: 'Massive cash grants & endless solar megawatts',
    shortBlurb:
      'Generous industrial grants and abundant desert sun let you scale rapidly, but arid aquifers and scorching heatwaves put intense pressure on Ultra-Pure Water and cooling.',
    fabipediaId: 'region_desert_subsidy',
    palette: {
      ground: '#f3e5d0',
      apron: '#f7efe3',
      accent: '#d97706',
      badgeBg: '#fef3c7',
      badgeText: '#92400e',
    },
    startingCashM: 265,
    startingGrantText: '$265M Sovereign Fab Grant + Solar Grid',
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
      'Huge $265M starting capital & -12% build costs',
      '+25% power output from solar-backed grid',
      'Lower starting geopolitical tension (14)',
    ],
    hazards: [
      '-22% UPW water yield & frequent drought risk',
      '-20% cooling efficiency in desert heat',
    ],
  },
  'northern-hydro': {
    id: 'northern-hydro',
    name: 'Northern Hydro Grid',
    tagline: 'Glacial cooling, pure meltwater & green power',
    shortBlurb:
      'Crisp arctic air, abundant hydroelectricity, and ultra-clean glacial water make high-yield physics a dream—if you invest early in talent academies and export logistics.',
    fabipediaId: 'region_northern_hydro',
    palette: {
      ground: '#dce8f5',
      apron: '#ebf2fa',
      accent: '#2563eb',
      badgeBg: '#dbeafe',
      badgeText: '#1e40af',
    },
    startingCashM: 212,
    startingGrantText: '$212M Green Industry Fund + Hydro Grid',
    startingRd: 19,
    startingTension: 15,
    startingMarketShare: 7,
    startingTalent: 44,
    modifiers: {
      powerMultiplier: 1.16,
      upwMultiplier: 1.18,
      coolingMultiplier: 1.2,
      buildCostMultiplier: 1.08,
      upkeepMultiplier: 0.97,
      rdMultiplier: 0.92,
      tensionGrowthPerQuarter: 0.9,
      defectDensityMultiplier: 0.99,
      marketAccessBonus: 0.93,
    },
    strengths: [
      '+20% cooling efficiency & +18% UPW output',
      '+16% reliable hydro power & low drought risk',
      'Clean ambient water cuts early utility stress',
    ],
    hazards: [
      'Lower starting talent (42) & remote freight (-12% market access)',
      '+10% construction cost & slower early R&D (-10%)',
    ],
  },
  'atlantic-corridor': {
    id: 'atlantic-corridor',
    name: 'Atlantic Treaty Corridor',
    tagline: 'Diplomatic stability & deep treaty markets',
    shortBlurb:
      'Protected by multi-nation trade accords and deep capital markets, the Atlantic Corridor keeps tension calm and buyers loyal, offsetting steeper labor and facility upkeep.',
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
      'Lowest tension growth (+0.45/qtr) & strong treaty shield',
      '+15% global market access & balanced utilities',
      '+8% R&D output from university partnerships',
    ],
    hazards: [
      '+12% facility upkeep & +8% construction cost',
      'Requires disciplined cashflow during node jumps',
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
