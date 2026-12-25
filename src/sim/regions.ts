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
};

export const REGION_LIST: RegionDefinition[] = [
  REGIONS['pacific-island'],
  REGIONS['desert-subsidy'],
  REGIONS['northern-hydro'],
  REGIONS['atlantic-corridor'],
];
