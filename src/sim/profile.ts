import { FABIPEDIA_BY_ID } from '../data/fabipedia';
import { TOTAL_FABIPEDIA_ENTRIES, computeCampaignScore } from './achievements';
import { computePlayerValuationM } from './chronicle';
import {
  type DailyChallengeHistoryEntry,
  encodeChallengeCode,
  evaluateDailyMedal,
  getDailySeedChallenge,
  recordDailyChallengeBest,
} from './dailySeed';
import { computeStreakMultiplier } from './gamification';
import { hasForbiddenObjectKeys } from './mods';
import { areMutatorsLeaderboardEligible } from './mutators';
import type { PersistentProfile, StorageLike } from './save';
import type { GameState } from './types';
import { NODE_ORDER } from './yieldPhysics';

export const META_PROFILE_SCHEMA_VERSION = 1;
export const STORAGE_KEY_META_PROFILE = 'wafer_state_meta_profile_v1';
export const MAX_DIRECTOR_XP = 9_999_999;

export type MedalTierRank = 'bronze' | 'silver' | 'gold' | 'platinum';

export type MedalTrackId =
  | 'physics_yield'
  | 'hardware_skus'
  | 'supply_logistics'
  | 'diplomacy_backroom'
  | 'defense_space'
  | 'cozy_mastery';

export type CleanroomThemeId =
  | 'cyan_prime'
  | 'emerald_iso'
  | 'amber_gold'
  | 'violet_euv'
  | 'lunar_silver';

export type BannerEmblemId =
  | 'wafer_disc'
  | 'euv_mirror'
  | 'scholar_crest'
  | 'hybrid_cube'
  | 'orbital_star'
  | 'angstrom_crown';

export interface DirectorRankSpec {
  tier: number; // 1..10
  title: string;
  minXp: number;
  badgeCode: string;
}

export const DIRECTOR_RANKS: readonly DirectorRankSpec[] = [
  { tier: 1, title: 'Lab Intern', minXp: 0, badgeCode: 'R1' },
  { tier: 2, title: 'Fab Shift Lead', minXp: 250, badgeCode: 'R2' },
  { tier: 3, title: 'Cleanroom Director', minXp: 700, badgeCode: 'R3' },
  { tier: 4, title: 'Silicon Architect', minXp: 1400, badgeCode: 'R4' },
  { tier: 5, title: 'Packaging Maestro', minXp: 2400, badgeCode: 'R5' },
  { tier: 6, title: 'Foundry Executive', minXp: 3800, badgeCode: 'R6' },
  { tier: 7, title: 'Global Strategist', minXp: 5600, badgeCode: 'R7' },
  { tier: 8, title: 'Orbital Pioneer', minXp: 7800, badgeCode: 'R8' },
  { tier: 9, title: 'Sovereign Mogul', minXp: 10500, badgeCode: 'R9' },
  { tier: 10, title: 'Wafer Legend', minXp: 14000, badgeCode: 'R10' },
];

export interface DirectorRankProgress {
  tier: number;
  title: string;
  badgeCode: string;
  xp: number;
  currentTierFloorXp: number;
  nextTierXp: number | null;
  nextTitle: string | null;
  progressPct: number;
}

export function getDirectorRankInfo(rawXp: number): DirectorRankProgress {
  const xp = Number.isFinite(rawXp)
    ? Math.max(0, Math.min(MAX_DIRECTOR_XP, Math.floor(rawXp)))
    : 0;
  let current = DIRECTOR_RANKS[0]!;
  let next: DirectorRankSpec | null = null;

  for (let i = 0; i < DIRECTOR_RANKS.length; i++) {
    const r = DIRECTOR_RANKS[i]!;
    if (xp >= r.minXp) {
      current = r;
      next = DIRECTOR_RANKS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      tier: current.tier,
      title: current.title,
      badgeCode: current.badgeCode,
      xp,
      currentTierFloorXp: current.minXp,
      nextTierXp: null,
      nextTitle: null,
      progressPct: 100,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((xp - current.minXp) / span) * 100)),
  );

  return {
    tier: current.tier,
    title: current.title,
    badgeCode: current.badgeCode,
    xp,
    currentTierFloorXp: current.minXp,
    nextTierXp: next.minXp,
    nextTitle: next.title,
    progressPct,
  };
}

export interface CleanroomThemeSpec {
  id: CleanroomThemeId;
  name: string;
  accentHex: string;
  unlockHint: string;
}

export const CLEANROOM_THEMES: readonly CleanroomThemeSpec[] = [
  {
    id: 'cyan_prime',
    name: 'Anodized Cyan Prime',
    accentHex: '#22d3ee',
    unlockHint: 'Starter Cleanroom Theme',
  },
  {
    id: 'emerald_iso',
    name: 'ISO-1 Laminar Emerald',
    accentHex: '#34d399',
    unlockHint: 'Reach Fab Shift Lead (Rank 2) or 3-Qtr Clean Batch Streak',
  },
  {
    id: 'amber_gold',
    name: 'Litho Safe-Light Gold',
    accentHex: '#fbbf24',
    unlockHint: 'Reach Silicon Architect (Rank 4) or earn 8 Medals',
  },
  {
    id: 'violet_euv',
    name: '13.5nm Extreme-UV Violet',
    accentHex: '#a78bfa',
    unlockHint: 'Reach Foundry Executive (Rank 6) or unlock 1.4nm High-NA',
  },
  {
    id: 'lunar_silver',
    name: 'Cislunar Titanium Silver',
    accentHex: '#e2e8f0',
    unlockHint: 'Reach Orbital Pioneer (Rank 8) or win a Campaign',
  },
];

export interface BannerEmblemSpec {
  id: BannerEmblemId;
  name: string;
  glyph: string;
  unlockHint: string;
}

export const BANNER_EMBLEMS: readonly BannerEmblemSpec[] = [
  {
    id: 'wafer_disc',
    name: '300mm Prime Wafer',
    glyph: '◎',
    unlockHint: 'Starter Foundry Emblem',
  },
  {
    id: 'euv_mirror',
    name: 'Bragg EUV Mirror',
    glyph: '◈',
    unlockHint: 'Reach Cleanroom Director (Rank 3)',
  },
  {
    id: 'scholar_crest',
    name: 'Fabipedia Scholar Crest',
    glyph: '✦',
    unlockHint: 'Master 1+ Fabipedia Quick Quiz',
  },
  {
    id: 'hybrid_cube',
    name: '3D Hybrid Chiplet Cube',
    glyph: '❖',
    unlockHint: 'Reach Packaging Maestro (Rank 5)',
  },
  {
    id: 'orbital_star',
    name: 'LEO Constellation Wing',
    glyph: '★',
    unlockHint: 'Launch an Orbital Payload or reach Rank 7',
  },
  {
    id: 'angstrom_crown',
    name: 'Angstrom Sovereign Crown',
    glyph: '♛',
    unlockHint: 'Win a Campaign or reach Sovereign Mogul (Rank 9)',
  },
];

export interface MedalTrackMeta {
  id: MedalTrackId;
  label: string;
  shapeMarker: string;
}

export const MEDAL_TRACKS: readonly MedalTrackMeta[] = [
  { id: 'physics_yield', label: 'Physics & Yield', shapeMarker: '●' },
  { id: 'hardware_skus', label: 'Hardware & SKUs', shapeMarker: '◆' },
  { id: 'supply_logistics', label: 'Supply & Logistics', shapeMarker: '▲' },
  { id: 'diplomacy_backroom', label: 'Diplomacy & Backroom', shapeMarker: '■' },
  { id: 'defense_space', label: 'Defense & Space', shapeMarker: '★' },
  { id: 'cozy_mastery', label: 'Cozy Mastery', shapeMarker: '✦' },
];

export interface MedalDefinition {
  id: string;
  track: MedalTrackId;
  title: string;
  description: string;
  unit: string;
  tiers: readonly [number, number, number, number]; // [bronze, silver, gold, platinum]
}

export const MEDAL_CABINET: readonly MedalDefinition[] = [
  // 1. Physics & Yield (6)
  {
    id: 'py_peak_yield',
    track: 'physics_yield',
    title: 'Six-Sigma Yield Whisperer',
    description: 'Reach peak wafer fabrication yield across any process node.',
    unit: '%',
    tiers: [75, 83, 90, 95],
  },
  {
    id: 'py_clean_streak',
    track: 'physics_yield',
    title: 'Clean Batch Cadence',
    description: 'Sustain consecutive Clean Batch quarters (>=78% yield).',
    unit: 'Qtrs',
    tiers: [2, 4, 7, 10],
  },
  {
    id: 'py_node_shrink',
    track: 'physics_yield',
    title: 'Angstrom Litho Shrink',
    description: 'Advance down the transistor scaling ladder (5nm to sub-1nm).',
    unit: 'Tier',
    tiers: [3, 4, 5, 6],
  },
  {
    id: 'py_iso_air',
    track: 'physics_yield',
    title: 'ISO-1 Laminar Air',
    description: 'Elevate campus Cleanroom Score with ULPA air filtration.',
    unit: 'ISO',
    tiers: [52, 70, 86, 100],
  },
  {
    id: 'py_metrology_net',
    track: 'physics_yield',
    title: 'E-Beam Defect Scanner',
    description: 'Expand campus metrology inspection coverage (scaled x100).',
    unit: 'Idx',
    tiers: [30, 65, 100, 135],
  },
  {
    id: 'py_green_loop',
    track: 'physics_yield',
    title: 'Closed-Loop Steward',
    description: 'Unlock physics, water-reclaim, and clean microgrid breakthroughs.',
    unit: 'Techs',
    tiers: [2, 5, 9, 14],
  },

  // 2. Hardware & SKUs (6)
  {
    id: 'hw_tapeouts',
    track: 'hardware_skus',
    title: 'Custom Silicon Foundry',
    description: 'Tape out custom CPUs, GPUs, ASICs, and Frontier chips.',
    unit: 'SKUs',
    tiers: [1, 3, 7, 14],
  },
  {
    id: 'hw_ontime_streak',
    track: 'hardware_skus',
    title: 'Cool-Envelope Tape-Out',
    description: 'Consecutive SKU launches hitting TDP cooling & review targets.',
    unit: 'Streak',
    tiers: [1, 2, 4, 7],
  },
  {
    id: 'hw_press_acclaim',
    track: 'hardware_skus',
    title: 'Editor’s Choice Press',
    description: 'Peak Tech Press review score (x10, e.g. 90 = 9.0/10).',
    unit: 'Pts',
    tiers: [72, 80, 88, 94],
  },
  {
    id: 'hw_benchmark_crown',
    track: 'hardware_skus',
    title: 'Benchmark Crown Reign',
    description: 'Hold active Benchmark Crown flagship architectures.',
    unit: 'Crowns',
    tiers: [1, 2, 4, 6],
  },
  {
    id: 'hw_chiplet_hbm',
    track: 'hardware_skus',
    title: '3D Chiplet & HBM Maestro',
    description: 'Active 2.5D/3D chiplet or HBM-stacked products in portfolio.',
    unit: 'SKUs',
    tiers: [1, 2, 3, 5],
  },
  {
    id: 'hw_frontier_class',
    track: 'hardware_skus',
    title: 'Full-Spectrum Architect',
    description: 'Distinct silicon compute classes taped out in one portfolio.',
    unit: 'Classes',
    tiers: [2, 3, 4, 6],
  },

  // 3. Supply & Logistics (6)
  {
    id: 'sl_dual_source',
    track: 'supply_logistics',
    title: 'Dual-Source Shield',
    description: 'Qualify secondary suppliers across critical material channels.',
    unit: 'Mats',
    tiers: [1, 3, 5, 8],
  },
  {
    id: 'sl_stockpile',
    track: 'supply_logistics',
    title: 'Rainy-Day Pantry',
    description: 'Accumulate total quarters of upstream material buffer reserves.',
    unit: 'Qtrs',
    tiers: [4, 9, 16, 24],
  },
  {
    id: 'sl_vertical_int',
    track: 'supply_logistics',
    title: 'Vertical Supply Sovereign',
    description: 'Vertically integrate upstream ingots, optics, and gas channels.',
    unit: 'Mats',
    tiers: [1, 2, 4, 6],
  },
  {
    id: 'sl_foup_esd',
    track: 'supply_logistics',
    title: 'Nitrogen FOUP Fleet',
    description: 'Upgrade ESD cleanroom shipping pods to eliminate transit loss.',
    unit: 'Tier',
    tiers: [1, 2, 3, 4],
  },
  {
    id: 'sl_contracts',
    track: 'supply_logistics',
    title: 'Side Contract Closer',
    description: 'Fulfill optional dynamic era side contracts across your career.',
    unit: 'Contracts',
    tiers: [1, 4, 10, 20],
  },
  {
    id: 'sl_megafab_builder',
    track: 'supply_logistics',
    title: 'Megafab Master Builder',
    description: 'Construct cleanroom facilities across all campaigns.',
    unit: 'Bldgs',
    tiers: [4, 12, 28, 60],
  },

  // 4. Diplomacy & Backroom (6)
  {
    id: 'db_diplomacy_streak',
    track: 'diplomacy_backroom',
    title: 'Peace & Chips Momentum',
    description: 'Consecutive quarters expanding share while keeping Tension <=42.',
    unit: 'Qtrs',
    tiers: [2, 4, 7, 10],
  },
  {
    id: 'db_clean_audit',
    track: 'diplomacy_backroom',
    title: 'Spotless Ledger Streak',
    description: 'Consecutive quarters with zero audit scandals or covert breaches.',
    unit: 'Qtrs',
    tiers: [3, 6, 12, 20],
  },
  {
    id: 'db_summit_allies',
    track: 'diplomacy_backroom',
    title: 'Ministerial Coalition',
    description: 'Build high trust (>=65 Affinity) with key diplomatic & industry VIPs.',
    unit: 'Allies',
    tiers: [1, 2, 3, 4],
  },
  {
    id: 'db_counter_intel',
    track: 'diplomacy_backroom',
    title: 'Honeytrap Sentinel',
    description: 'Execute covert counter-intel and reconnaissance operations.',
    unit: 'Ops',
    tiers: [1, 3, 6, 12],
  },
  {
    id: 'db_ma_tycoon',
    track: 'diplomacy_backroom',
    title: 'Silicon M&A Dealmaker',
    description: 'Acquire rival semiconductor corporations into your group.',
    unit: 'Corps',
    tiers: [1, 2, 3, 5],
  },
  {
    id: 'db_market_share',
    track: 'diplomacy_backroom',
    title: 'Global Foundry Hegemon',
    description: 'Capture peak global semiconductor market share.',
    unit: '%',
    tiers: [20, 35, 46, 60],
  },

  // 5. Defense & Space (6)
  {
    id: 'ds_trusted_tier',
    track: 'defense_space',
    title: 'Trusted Vault Clearance',
    description: 'Advance accredited defense foundry clearance tiers.',
    unit: 'Tier',
    tiers: [1, 2, 3, 4],
  },
  {
    id: 'ds_orbital_launches',
    track: 'defense_space',
    title: 'LEO Launch Director',
    description: 'Complete orbital satellite & compute payload launches.',
    unit: 'Launches',
    tiers: [1, 2, 5, 10],
  },
  {
    id: 'ds_orbital_cores',
    track: 'defense_space',
    title: 'Solar Space Datacenter',
    description: 'Deploy orbital AI compute core clusters in Low-Earth Orbit.',
    unit: 'Cores',
    tiers: [1, 2, 3, 5],
  },
  {
    id: 'ds_crisis_veteran',
    track: 'defense_space',
    title: 'Crisis SitRep Commander',
    description: 'Weather regional earthquakes, typhoons, and supply shocks.',
    unit: 'Events',
    tiers: [2, 6, 14, 28],
  },
  {
    id: 'ds_space_tech',
    track: 'defense_space',
    title: 'Zero-G Crystal Pioneer',
    description: 'Research orbital, microgravity, and frontier technologies.',
    unit: 'Techs',
    tiers: [1, 2, 4, 6],
  },
  {
    id: 'ds_scientists',
    track: 'defense_space',
    title: 'Principal Laureate Lab',
    description: 'Recruit world-class principal scientists to your campus.',
    unit: 'PhDs',
    tiers: [1, 2, 3, 5],
  },

  // 6. Cozy Mastery (6 -> 36 Total)
  {
    id: 'cm_fabipedia',
    track: 'cozy_mastery',
    title: 'Fabipedia Field Archivist',
    description: 'Discover entries across the collectible Fabipedia Field Codex.',
    unit: 'Pages',
    tiers: [16, 40, 72, TOTAL_FABIPEDIA_ENTRIES],
  },
  {
    id: 'cm_quiz_scholar',
    track: 'cozy_mastery',
    title: 'Fabipedia Scholar',
    description: 'Master optional Quick-Quiz physics & economics flashcards.',
    unit: 'Quizzes',
    tiers: [1, 8, 24, 50],
  },
  {
    id: 'cm_daily_challenger',
    track: 'cozy_mastery',
    title: 'Daily Seed Contender',
    description: 'Record Personal Best runs in the UTC Daily Seed Challenge.',
    unit: 'Dailies',
    tiers: [1, 3, 7, 15],
  },
  {
    id: 'cm_valuation',
    track: 'cozy_mastery',
    title: 'Sovereign Valuation Peak',
    description: 'Reach highest foundry enterprise valuation ($M).',
    unit: '$M',
    tiers: [500, 1100, 2000, 3200],
  },
  {
    id: 'cm_campaigns_won',
    track: 'cozy_mastery',
    title: 'Hall of Silicon Victors',
    description: 'Win campaigns across Freeplay, Story Acts, or Ironman.',
    unit: 'Wins',
    tiers: [1, 3, 6, 12],
  },
  {
    id: 'cm_quarters_led',
    track: 'cozy_mastery',
    title: 'One-More-Quarter Veteran',
    description: 'Lead cleanroom operations across lifetime quarters.',
    unit: 'Qtrs',
    tiers: [8, 25, 65, 140],
  },
];

export const MEDAL_BY_ID: Record<string, MedalDefinition> = Object.fromEntries(
  MEDAL_CABINET.map((m) => [m.id, m]),
);

const TIER_ORDER: MedalTierRank[] = ['bronze', 'silver', 'gold', 'platinum'];

export function evaluateMedalTier(
  def: MedalDefinition,
  value: number,
): {
  earnedTier: MedalTierRank | null;
  nextTier: MedalTierRank | null;
  nextTarget: number;
  progressPct: number;
} {
  const safeVal = Number.isFinite(value) ? Math.max(0, value) : 0;
  let earnedIdx = -1;
  for (let i = 0; i < 4; i++) {
    if (safeVal >= def.tiers[i]!) earnedIdx = i;
  }

  if (earnedIdx === 3) {
    return {
      earnedTier: 'platinum',
      nextTier: null,
      nextTarget: def.tiers[3],
      progressPct: 100,
    };
  }

  const nextIdx = earnedIdx + 1;
  const floor = earnedIdx >= 0 ? def.tiers[earnedIdx]! : 0;
  const target = def.tiers[nextIdx]!;
  const span = Math.max(1, target - floor);
  const pct = Math.max(0, Math.min(100, Math.round(((safeVal - floor) / span) * 100)));

  return {
    earnedTier: earnedIdx >= 0 ? TIER_ORDER[earnedIdx]! : null,
    nextTier: TIER_ORDER[nextIdx]!,
    nextTarget: target,
    progressPct: pct,
  };
}

export interface RunHighWaterMark {
  quarter: number;
  buildings: number;
  skus: number;
  contracts: number;
  crises: number;
  launches: number;
}

export interface PlayerMetaProfile {
  schemaVersion: number;
  directorXp: number;
  gamesPlayed: number;
  gamesWon: number;
  quartersPlayedTotal: number;
  buildingsBuiltTotal: number;
  skusLaunchedTotal: number;
  contractsCompletedTotal: number;
  crisesResolvedTotal: number;
  orbitalLaunchesTotal: number;
  bestYieldPct: number;
  fastest14nmQuarter: number | null;
  highestValuationM: number;
  bestFoundryScore: number;
  bestSeedCode: string;
  longestCleanBatchStreak: number;
  longestTapeOutStreak: number;
  longestCleanAuditStreak: number;
  longestDiplomacyStreak: number;
  discoveredFabipedia: string[];
  masteredQuizIds: string[];
  medalProgress: Record<string, number>;
  unlockedMedals: Record<string, MedalTierRank>;
  dailyHistory: DailyChallengeHistoryEntry[];
  unlockedThemes: CleanroomThemeId[];
  activeTheme: CleanroomThemeId;
  unlockedEmblems: BannerEmblemId[];
  activeEmblem: BannerEmblemId;
  recordedRunKeys: string[];
  runHighWater?: Record<string, RunHighWaterMark>;
}

export function createDefaultMetaProfile(): PlayerMetaProfile {
  return {
    schemaVersion: META_PROFILE_SCHEMA_VERSION,
    directorXp: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    quartersPlayedTotal: 0,
    buildingsBuiltTotal: 0,
    skusLaunchedTotal: 0,
    contractsCompletedTotal: 0,
    crisesResolvedTotal: 0,
    orbitalLaunchesTotal: 0,
    bestYieldPct: 0,
    fastest14nmQuarter: null,
    highestValuationM: 0,
    bestFoundryScore: 0,
    bestSeedCode: 'WFR-2026-A7',
    longestCleanBatchStreak: 0,
    longestTapeOutStreak: 0,
    longestCleanAuditStreak: 0,
    longestDiplomacyStreak: 0,
    discoveredFabipedia: [],
    masteredQuizIds: [],
    medalProgress: {},
    unlockedMedals: {},
    dailyHistory: [],
    unlockedThemes: ['cyan_prime'],
    activeTheme: 'cyan_prime',
    unlockedEmblems: ['wafer_disc'],
    activeEmblem: 'wafer_disc',
    recordedRunKeys: [],
    runHighWater: {},
  };
}

function clampInt(v: unknown, lo: number, hi: number, fallback = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(lo, Math.min(hi, Math.floor(v)));
}

function clampFloat(v: unknown, lo: number, hi: number, fallback = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Number(Math.max(lo, Math.min(hi, v)).toFixed(2));
}

function cleanStringList(v: unknown, cap = 500): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of v) {
    if (typeof item === 'string' && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= cap) break;
    }
  }
  return out;
}

function computeUnlockedCosmetics(p: PlayerMetaProfile): {
  themes: CleanroomThemeId[];
  emblems: BannerEmblemId[];
} {
  const rank = getDirectorRankInfo(p.directorXp).tier;
  const medalCount = Object.keys(p.unlockedMedals).length;

  const themes = new Set<CleanroomThemeId>(['cyan_prime', ...p.unlockedThemes]);
  if (rank >= 2 || p.longestCleanBatchStreak >= 3) themes.add('emerald_iso');
  if (rank >= 4 || medalCount >= 8) themes.add('amber_gold');
  if (rank >= 6 || p.fastest14nmQuarter !== null) themes.add('violet_euv');
  if (rank >= 8 || p.gamesWon >= 1) themes.add('lunar_silver');

  const emblems = new Set<BannerEmblemId>(['wafer_disc', ...p.unlockedEmblems]);
  if (rank >= 3) emblems.add('euv_mirror');
  if (p.masteredQuizIds.length >= 1) emblems.add('scholar_crest');
  if (rank >= 5) emblems.add('hybrid_cube');
  if (p.orbitalLaunchesTotal >= 1 || rank >= 7) emblems.add('orbital_star');
  if (p.gamesWon >= 1 || rank >= 9) emblems.add('angstrom_crown');

  return {
    themes: Array.from(themes),
    emblems: Array.from(emblems),
  };
}

/**
 * Validates and migrates raw v0/legacy or v1 profile JSON cleanly with zero NaN/overflow.
 */
export function migrateMetaProfile(
  raw: unknown,
  legacyV5?: Partial<PersistentProfile> | null,
): PlayerMetaProfile {
  const base = createDefaultMetaProfile();
  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw) && !hasForbiddenObjectKeys(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const legacyFab = cleanStringList(legacyV5?.discoveredFabipedia).filter((id) =>
    Object.prototype.hasOwnProperty.call(FABIPEDIA_BY_ID, id),
  );
  const discoveredFabipedia = Array.from(
    new Set([
      ...legacyFab,
      ...cleanStringList(obj.discoveredFabipedia).filter((id) =>
        Object.prototype.hasOwnProperty.call(FABIPEDIA_BY_ID, id),
      ),
    ]),
  );
  const masteredQuizIds = cleanStringList(obj.masteredQuizIds).filter((id) =>
    Object.prototype.hasOwnProperty.call(FABIPEDIA_BY_ID, id),
  );

  // Migrate legacy dailyScores if dailyHistory is empty
  let dailyHistory: DailyChallengeHistoryEntry[] = [];
  if (Array.isArray(obj.dailyHistory)) {
    for (const item of obj.dailyHistory) {
      if (item && typeof item === 'object' && typeof (item as DailyChallengeHistoryEntry).dateKey === 'string') {
        const d = item as DailyChallengeHistoryEntry;
        dailyHistory = recordDailyChallengeBest(dailyHistory, {
          dateKey: d.dateKey,
          seedCode: typeof d.seedCode === 'string' ? d.seedCode : `DAILY-${d.dateKey}`,
          challengeCode: typeof d.challengeCode === 'string' ? d.challengeCode : '',
          regionId: d.regionId ?? 'pacific-island',
          mutators: Array.isArray(d.mutators) ? d.mutators : [],
          score: clampInt(d.score, 0, 1_000_000),
          medal: d.medal ?? 'none',
          activeNode: d.activeNode ?? '28nm',
          yieldPct: clampFloat(d.yieldPct, 0, 100),
          quarters: clampInt(d.quarters, 1, 999, 1),
          savedAtIso: typeof d.savedAtIso === 'string' ? d.savedAtIso : new Date().toISOString(),
        });
      }
    }
  }
  if (dailyHistory.length === 0 && Array.isArray(legacyV5?.dailyScores)) {
    for (const ld of legacyV5.dailyScores) {
      if (!ld?.dateKey) continue;
      dailyHistory = recordDailyChallengeBest(dailyHistory, {
        dateKey: ld.dateKey,
        seedCode: ld.seedCode,
        challengeCode: '',
        regionId: 'pacific-island',
        mutators: [],
        score: clampInt(ld.score, 0, 1_000_000),
        medal: ld.score >= 2200 ? 'gold' : ld.score >= 1800 ? 'silver' : ld.score >= 1400 ? 'bronze' : 'none',
        activeNode: ld.activeNode ?? '28nm',
        yieldPct: clampFloat(ld.yieldPct, 0, 100),
        quarters: clampInt(ld.quarter, 1, 999, 1),
        savedAtIso: ld.savedAtIso || new Date().toISOString(),
      });
    }
  }

  const medalProgress: Record<string, number> = {};
  if (obj.medalProgress && typeof obj.medalProgress === 'object') {
    for (const [k, v] of Object.entries(obj.medalProgress as Record<string, unknown>)) {
      if (MEDAL_BY_ID[k]) {
        medalProgress[k] = clampFloat(v, 0, 10_000_000);
      }
    }
  }
  // Seed Fabipedia & Quiz & Daily progress baselines
  medalProgress.cm_fabipedia = Math.max(medalProgress.cm_fabipedia ?? 0, discoveredFabipedia.length);
  medalProgress.cm_quiz_scholar = Math.max(medalProgress.cm_quiz_scholar ?? 0, masteredQuizIds.length);
  medalProgress.cm_daily_challenger = Math.max(medalProgress.cm_daily_challenger ?? 0, dailyHistory.length);

  const unlockedMedals: Record<string, MedalTierRank> = {};
  for (const def of MEDAL_CABINET) {
    const val = medalProgress[def.id] ?? 0;
    const ev = evaluateMedalTier(def, val);
    if (ev.earnedTier) unlockedMedals[def.id] = ev.earnedTier;
  }

  // Legacy achievement bonus XP migration if upgrading from v0
  const legacyAchCount = Array.isArray(legacyV5?.unlockedAchievements)
    ? legacyV5.unlockedAchievements.length
    : 0;
  const migratedXpFloor = legacyAchCount * 45 + discoveredFabipedia.length * 8;

  const validThemeIds = new Set(CLEANROOM_THEMES.map((t) => t.id));
  const validEmblemIds = new Set(BANNER_EMBLEMS.map((e) => e.id));

  const draft: PlayerMetaProfile = {
    ...base,
    schemaVersion: META_PROFILE_SCHEMA_VERSION,
    directorXp: Math.max(
      obj.directorXp === undefined ? migratedXpFloor : 0,
      clampInt(obj.directorXp, 0, MAX_DIRECTOR_XP, migratedXpFloor),
    ),
    gamesPlayed: clampInt(obj.gamesPlayed, 0, 1_000_000),
    gamesWon: clampInt(obj.gamesWon, 0, 1_000_000),
    quartersPlayedTotal: clampInt(obj.quartersPlayedTotal, 0, 10_000_000),
    buildingsBuiltTotal: clampInt(obj.buildingsBuiltTotal, 0, 10_000_000),
    skusLaunchedTotal: clampInt(obj.skusLaunchedTotal, 0, 10_000_000),
    contractsCompletedTotal: clampInt(obj.contractsCompletedTotal, 0, 10_000_000),
    crisesResolvedTotal: clampInt(obj.crisesResolvedTotal, 0, 10_000_000),
    orbitalLaunchesTotal: clampInt(obj.orbitalLaunchesTotal, 0, 10_000_000),
    bestYieldPct: clampFloat(obj.bestYieldPct, 0, 100),
    fastest14nmQuarter:
      typeof obj.fastest14nmQuarter === 'number' &&
      Number.isFinite(obj.fastest14nmQuarter) &&
      obj.fastest14nmQuarter >= 1
        ? Math.floor(obj.fastest14nmQuarter)
        : null,
    highestValuationM: clampInt(obj.highestValuationM, 0, 100_000_000),
    bestFoundryScore: clampInt(obj.bestFoundryScore, 0, 100_000_000),
    bestSeedCode:
      typeof obj.bestSeedCode === 'string' && obj.bestSeedCode.trim().length > 0
        ? obj.bestSeedCode.trim().slice(0, 32)
        : 'WFR-2026-A7',
    longestCleanBatchStreak: clampInt(obj.longestCleanBatchStreak, 0, 9999),
    longestTapeOutStreak: clampInt(obj.longestTapeOutStreak, 0, 9999),
    longestCleanAuditStreak: clampInt(obj.longestCleanAuditStreak, 0, 9999),
    longestDiplomacyStreak: clampInt(obj.longestDiplomacyStreak, 0, 9999),
    discoveredFabipedia,
    masteredQuizIds,
    medalProgress,
    unlockedMedals,
    dailyHistory,
    unlockedThemes: cleanStringList(obj.unlockedThemes).filter((id): id is CleanroomThemeId =>
      validThemeIds.has(id as CleanroomThemeId),
    ),
    activeTheme: validThemeIds.has(obj.activeTheme as CleanroomThemeId)
      ? (obj.activeTheme as CleanroomThemeId)
      : 'cyan_prime',
    unlockedEmblems: cleanStringList(obj.unlockedEmblems).filter((id): id is BannerEmblemId =>
      validEmblemIds.has(id as BannerEmblemId),
    ),
    activeEmblem: validEmblemIds.has(obj.activeEmblem as BannerEmblemId)
      ? (obj.activeEmblem as BannerEmblemId)
      : 'wafer_disc',
    recordedRunKeys: cleanStringList(obj.recordedRunKeys, 64),
  };

  const cosmetics = computeUnlockedCosmetics(draft);
  draft.unlockedThemes = cosmetics.themes;
  draft.unlockedEmblems = cosmetics.emblems;
  if (!draft.unlockedThemes.includes(draft.activeTheme)) draft.activeTheme = 'cyan_prime';
  if (!draft.unlockedEmblems.includes(draft.activeEmblem)) draft.activeEmblem = 'wafer_disc';
  return draft;
}

export function loadMetaProfileFromStorage(
  storage: StorageLike | null | undefined,
  legacyV5?: Partial<PersistentProfile> | null,
): PlayerMetaProfile {
  if (!storage) return migrateMetaProfile(null, legacyV5);
  try {
    const raw = storage.getItem(STORAGE_KEY_META_PROFILE);
    if (!raw) return migrateMetaProfile(null, legacyV5);
    return migrateMetaProfile(JSON.parse(raw), legacyV5);
  } catch {
    return migrateMetaProfile(null, legacyV5);
  }
}

export function saveMetaProfileToStorage(
  storage: StorageLike | null | undefined,
  profile: PlayerMetaProfile,
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY_META_PROFILE, JSON.stringify(profile));
  } catch {
    // Safe quota fallback
  }
}

function tierRankIndex(t: MedalTierRank | undefined | null): number {
  if (!t) return -1;
  return TIER_ORDER.indexOf(t);
}

/**
 * Pure synchronization of live GameState milestones into the persistent PlayerMetaProfile.
 */
export function syncMetaProfileWithState(
  prev: PlayerMetaProfile,
  state: GameState,
  deltas: {
    quartersAdvanced?: number;
    buildingsBuilt?: number;
    skusLaunched?: number;
    contractsCompleted?: number;
    crisesResolved?: number;
    orbitalLaunched?: number;
    newGameStarted?: boolean;
  } = {},
): {
  profile: PlayerMetaProfile;
  xpGained: number;
  newlyEarnedMedals: { medalId: string; title: string; tier: MedalTierRank }[];
  rankUpTitle: string | null;
} {
  const prevRank = getDirectorRankInfo(prev.directorXp);
  const streaks = state.streaks ?? {
    cleanBatch: 0,
    bestCleanBatch: 0,
    onTimeTapeOut: 0,
    bestOnTimeTapeOut: 0,
    cleanAudit: 0,
    bestCleanAudit: 0,
    diplomacyMomentum: 0,
    bestDiplomacyMomentum: 0,
  };
  const streakMult = computeStreakMultiplier(streaks);
  const mutatorEligible = areMutatorsLeaderboardEligible(state.activeMutators ?? []);
  const leaderboardEligible =
    mutatorEligible &&
    !state.leaderboardDisqualified &&
    state.difficulty !== 'cozy' &&
    !state.activeModPack;

  // Per-seed high-water mark prevents Rollback 1Q or Daily Seed re-roll XP/stat farming
  const runSeedKey = `${state.challengeMode}_${state.dailyDateKey ?? state.seedCode}_${state.regionId}_${state.difficulty}`;
  const prevHighWaterMap = prev.runHighWater ?? {};
  const prevHw: RunHighWaterMark = prevHighWaterMap[runSeedKey] ?? {
    quarter: 1,
    buildings: 0,
    skus: 0,
    contracts: 0,
    crises: 0,
    launches: 0,
  };
  const liveSkusLaunched = Math.max(0, state.skus.length - 1);
  const liveContracts = state.contractsCompleted ?? 0;
  const liveCrises = state.eventHistory.length;

  let xpGain = 0;
  const qAdv = Math.min(
    Math.max(0, Math.floor(deltas.quartersAdvanced ?? 0)),
    Math.max(0, state.quarter - prevHw.quarter),
  );
  const bBuilt = Math.min(
    Math.max(0, Math.floor(deltas.buildingsBuilt ?? 0)),
    Math.max(0, state.buildingsConstructed - prevHw.buildings),
  );
  const sLaunched = Math.min(
    Math.max(0, Math.floor(deltas.skusLaunched ?? 0)),
    Math.max(0, liveSkusLaunched - prevHw.skus),
  );
  const cDone = Math.min(
    Math.max(0, Math.floor(deltas.contractsCompleted ?? 0)),
    Math.max(0, liveContracts - prevHw.contracts),
  );
  const crDone = Math.min(
    Math.max(0, Math.floor(deltas.crisesResolved ?? 0)),
    Math.max(0, liveCrises - prevHw.crises),
  );
  const orbDone = Math.min(
    Math.max(0, Math.floor(deltas.orbitalLaunched ?? 0)),
    Math.max(0, state.orbitalLaunches - prevHw.launches),
  );

  const nextHw: RunHighWaterMark = {
    quarter: Math.max(prevHw.quarter, state.quarter),
    buildings: Math.max(prevHw.buildings, state.buildingsConstructed),
    skus: Math.max(prevHw.skus, liveSkusLaunched),
    contracts: Math.max(prevHw.contracts, liveContracts),
    crises: Math.max(prevHw.crises, liveCrises),
    launches: Math.max(prevHw.launches, state.orbitalLaunches),
  };
  const hwEntries = Object.entries({ ...prevHighWaterMap, [runSeedKey]: nextHw }).slice(-32);
  const nextRunHighWater = Object.fromEntries(hwEntries);

  xpGain += Math.round(qAdv * 14 * streakMult);
  xpGain += bBuilt * 8;
  xpGain += sLaunched * 28;
  xpGain += cDone * 65;
  xpGain += crDone * 18;
  xpGain += orbDone * 55;

  // New Fabipedia discovery XP (+12 XP per newly discovered valid entry)
  const fabSet = new Set(prev.discoveredFabipedia);
  let newFabCount = 0;
  for (const fid of state.unlockedFabipedia) {
    if (!Object.prototype.hasOwnProperty.call(FABIPEDIA_BY_ID, fid)) continue;
    if (!fabSet.has(fid)) {
      fabSet.add(fid);
      newFabCount++;
    }
  }
  xpGain += newFabCount * 12;

  // Check game start / completion deduplication (re-rolling same seed does not inflate gamesPlayed)
  const startKey = `START_${runSeedKey}`;
  const recordedRunKeys = [...prev.recordedRunKeys];
  let gamesPlayed = prev.gamesPlayed;
  if (deltas.newGameStarted && !recordedRunKeys.includes(startKey)) {
    recordedRunKeys.push(startKey);
    gamesPlayed += 1;
  }
  let gamesWon = prev.gamesWon;
  const isWon =
    state.status === 'won' ||
    state.status === 'won_space' ||
    state.status === 'won_takeover';

  if (state.status !== 'playing') {
    const endKey = `${state.seedCode}_Q${state.quarter}_${state.status}`;
    if (!recordedRunKeys.includes(endKey)) {
      recordedRunKeys.push(endKey);
      if (gamesPlayed === 0) gamesPlayed = 1;
      if (isWon) {
        gamesWon += 1;
        xpGain += Math.round(320 * streakMult);
      } else {
        xpGain += 85;
      }
    }
  }

  const valuationM = computePlayerValuationM(state);
  const rawScore = computeCampaignScore(state);
  const peakYield = Math.max(prev.bestYieldPct, state.peakYieldPct, state.yieldBreakdown.yieldPct);

  let fastest14nm = prev.fastest14nmQuarter;
  if (state.unlockedNodes.includes('1.4nm')) {
    fastest14nm =
      fastest14nm === null ? state.quarter : Math.min(fastest14nm, state.quarter);
  }

  const highestValuationM = Math.max(prev.highestValuationM, valuationM);
  let bestFoundryScore = prev.bestFoundryScore;
  let bestSeedCode = prev.bestSeedCode;
  if (leaderboardEligible && rawScore >= bestFoundryScore) {
    bestFoundryScore = rawScore;
    bestSeedCode = state.seedCode;
  }

  const quartersPlayedTotal = prev.quartersPlayedTotal + qAdv;
  const buildingsBuiltTotal = Math.max(
    prev.buildingsBuiltTotal + bBuilt,
    state.buildingsConstructed,
  );
  const skusLaunchedTotal = Math.max(
    prev.skusLaunchedTotal + sLaunched,
    Math.max(0, state.skus.length - 1),
  );
  const contractsCompletedTotal = Math.max(
    prev.contractsCompletedTotal + cDone,
    state.contractsCompleted ?? 0,
  );
  const crisesResolvedTotal = Math.max(
    prev.crisesResolvedTotal + crDone,
    state.eventHistory.length,
  );
  const orbitalLaunchesTotal = Math.max(
    prev.orbitalLaunchesTotal + orbDone,
    state.orbitalLaunches,
  );

  const longestCleanBatchStreak = Math.max(
    prev.longestCleanBatchStreak,
    streaks.bestCleanBatch,
    streaks.cleanBatch,
  );
  const longestTapeOutStreak = Math.max(
    prev.longestTapeOutStreak,
    streaks.bestOnTimeTapeOut,
    streaks.onTimeTapeOut,
  );
  const longestCleanAuditStreak = Math.max(
    prev.longestCleanAuditStreak,
    streaks.bestCleanAudit,
    streaks.cleanAudit,
  );
  const longestDiplomacyStreak = Math.max(
    prev.longestDiplomacyStreak,
    streaks.bestDiplomacyMomentum,
    streaks.diplomacyMomentum,
  );

  // Daily Seed Personal Best history (last 30 days) — strictly verifies official Daily Seed spec
  let dailyHistory = prev.dailyHistory;
  if (state.challengeMode === 'daily_challenge' && state.dailyDateKey && leaderboardEligible) {
    const spec = getDailySeedChallenge(new Date(`${state.dailyDateKey}T12:00:00Z`));
    const expectedMuts = [...spec.mutators].sort().join(',');
    const actualMuts = [...(state.activeMutators ?? [])].sort().join(',');
    if (
      state.seedCode === spec.seedCode &&
      state.regionId === spec.regionId &&
      state.difficulty === spec.difficulty &&
      expectedMuts === actualMuts
    ) {
      const medal = evaluateDailyMedal(rawScore, spec.thresholds);
      dailyHistory = recordDailyChallengeBest(dailyHistory, {
        dateKey: state.dailyDateKey,
        seedCode: state.seedCode,
        challengeCode: encodeChallengeCode({
          seedCode: state.seedCode,
          regionId: state.regionId,
          difficulty: state.difficulty,
          mutators: state.activeMutators ?? [],
        }),
        regionId: state.regionId,
        mutators: [...(state.activeMutators ?? [])],
        score: rawScore,
        medal,
        activeNode: state.activeNode,
        yieldPct: Number(state.yieldBreakdown.yieldPct.toFixed(1)),
        quarters: state.quarter,
        savedAtIso: new Date().toISOString(),
      });
    }
  }

  // Evaluate all 36 medal metrics monotonically
  const maxNodeOrd = Math.max(
    ...state.unlockedNodes.map((n) => NODE_ORDER.indexOf(n)),
    0,
  );
  const bestPressX10 = state.skus.reduce(
    (mx, s) => Math.max(mx, Math.round((s.pressReview?.overallScore ?? 0) * 10)),
    0,
  );
  const crownCount = state.skus.filter((s) => s.active && s.benchmarkCrown).length;
  const chipletHbmCount = state.skus.filter(
    (s) =>
      s.architecture.layout !== 'monolithic' ||
      s.architecture.memoryTier === 'hbm3e_class' ||
      s.architecture.memoryTier === 'hbm4_class',
  ).length;
  const distinctClasses = new Set(state.skus.map((s) => s.architecture.computeClass)).size;
  const dualCount = state.supplyChain.filter((m) => m.dualSourced || m.verticalIntegrated).length;
  const stockpileTotal = Math.floor(
    state.supplyChain.reduce((acc, m) => acc + m.stockpileQuarters, 0),
  );
  const vertCount = state.supplyChain.filter((m) => m.verticalIntegrated).length;
  const esdScore =
    state.logistics.esdCleanroomPackagingTier === 3 &&
    state.quarter >= 10 &&
    state.supplyBottlenecks.length === 0
      ? 4
      : state.logistics.esdCleanroomPackagingTier;
  const alliesCount = state.characters.filter((c) => c.affinity >= 65).length;
  const corpsOwned = state.corps.filter((c) => c.acquiredByPlayer).length;
  const trustedScore =
    state.defenseTier === 3 && isWon ? 4 : state.defenseTier;
  const spaceFrontierTechs = state.unlockedTechs.filter(
    (t) => t.startsWith('space_') || t.startsWith('exp1_'),
  ).length;
  const recruitedScientists = state.scientists.filter((s) => s.recruited).length;

  const candidateMetrics: Record<string, number> = {
    py_peak_yield: Number(peakYield.toFixed(1)),
    py_clean_streak: longestCleanBatchStreak,
    py_node_shrink: maxNodeOrd,
    py_iso_air: Math.round(state.resources.cleanroomScore),
    py_metrology_net: Math.round(state.resources.metrologyCoverage * 100),
    py_green_loop: state.unlockedTechs.length,

    hw_tapeouts: skusLaunchedTotal,
    hw_ontime_streak: longestTapeOutStreak,
    hw_press_acclaim: bestPressX10,
    hw_benchmark_crown: crownCount,
    hw_chiplet_hbm: chipletHbmCount,
    hw_frontier_class: distinctClasses,

    sl_dual_source: dualCount,
    sl_stockpile: stockpileTotal,
    sl_vertical_int: vertCount,
    sl_foup_esd: esdScore,
    sl_contracts: contractsCompletedTotal,
    sl_megafab_builder: buildingsBuiltTotal,

    db_diplomacy_streak: longestDiplomacyStreak,
    db_clean_audit: longestCleanAuditStreak,
    db_summit_allies: alliesCount,
    db_counter_intel: state.opsExecuted,
    db_ma_tycoon: corpsOwned,
    db_market_share: Number(Math.max(state.peakMarketShare, state.marketShare).toFixed(1)),

    ds_trusted_tier: trustedScore,
    ds_orbital_launches: orbitalLaunchesTotal,
    ds_orbital_cores: state.orbitalCoreLaunches,
    ds_crisis_veteran: crisesResolvedTotal,
    ds_space_tech: spaceFrontierTechs,
    ds_scientists: recruitedScientists,

    cm_fabipedia: fabSet.size,
    cm_quiz_scholar: prev.masteredQuizIds.length,
    cm_daily_challenger: dailyHistory.length,
    cm_valuation: highestValuationM,
    cm_campaigns_won: gamesWon,
    cm_quarters_led: quartersPlayedTotal,
  };

  const medalProgress: Record<string, number> = { ...prev.medalProgress };
  const unlockedMedals: Record<string, MedalTierRank> = { ...prev.unlockedMedals };
  const newlyEarnedMedals: { medalId: string; title: string; tier: MedalTierRank }[] = [];

  for (const def of MEDAL_CABINET) {
    const nextVal = Math.max(medalProgress[def.id] ?? 0, candidateMetrics[def.id] ?? 0);
    medalProgress[def.id] = nextVal;
    const ev = evaluateMedalTier(def, nextVal);
    if (ev.earnedTier) {
      const oldIdx = tierRankIndex(unlockedMedals[def.id]);
      const newIdx = tierRankIndex(ev.earnedTier);
      if (newIdx > oldIdx) {
        unlockedMedals[def.id] = ev.earnedTier;
        newlyEarnedMedals.push({
          medalId: def.id,
          title: def.title,
          tier: ev.earnedTier,
        });
        xpGain += (newIdx + 1) * 35;
      }
    }
  }

  const nextDirectorXp = Math.min(MAX_DIRECTOR_XP, prev.directorXp + xpGain);
  const nextRank = getDirectorRankInfo(nextDirectorXp);
  const rankUpTitle = nextRank.tier > prevRank.tier ? nextRank.title : null;

  const updated: PlayerMetaProfile = {
    ...prev,
    schemaVersion: META_PROFILE_SCHEMA_VERSION,
    directorXp: nextDirectorXp,
    gamesPlayed,
    gamesWon,
    quartersPlayedTotal,
    buildingsBuiltTotal,
    skusLaunchedTotal,
    contractsCompletedTotal,
    crisesResolvedTotal,
    orbitalLaunchesTotal,
    bestYieldPct: Number(peakYield.toFixed(1)),
    fastest14nmQuarter: fastest14nm,
    highestValuationM,
    bestFoundryScore,
    bestSeedCode,
    longestCleanBatchStreak,
    longestTapeOutStreak,
    longestCleanAuditStreak,
    longestDiplomacyStreak,
    discoveredFabipedia: Array.from(fabSet),
    medalProgress,
    unlockedMedals,
    dailyHistory,
    recordedRunKeys: recordedRunKeys.slice(-64),
    runHighWater: nextRunHighWater,
  };

  const cosmetics = computeUnlockedCosmetics(updated);
  updated.unlockedThemes = cosmetics.themes;
  updated.unlockedEmblems = cosmetics.emblems;

  return {
    profile: updated,
    xpGained: nextDirectorXp - prev.directorXp,
    newlyEarnedMedals,
    rankUpTitle,
  };
}

/**
 * Awards +45 Director XP & advances the "Fabipedia Scholar" medal when a player answers
 * an optional Quick-Quiz flashcard correctly for the first time.
 */
export function recordQuizMastery(
  prev: PlayerMetaProfile,
  entryId: string,
): {
  profile: PlayerMetaProfile;
  xpGained: number;
  alreadyMastered: boolean;
  scholarTier: MedalTierRank | null;
} {
  if (
    typeof entryId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(FABIPEDIA_BY_ID, entryId)
  ) {
    return {
      profile: prev,
      xpGained: 0,
      alreadyMastered: false,
      scholarTier: prev.unlockedMedals.cm_quiz_scholar ?? null,
    };
  }
  if (prev.masteredQuizIds.includes(entryId)) {
    return {
      profile: prev,
      xpGained: 0,
      alreadyMastered: true,
      scholarTier: prev.unlockedMedals.cm_quiz_scholar ?? null,
    };
  }

  const masteredQuizIds = [...prev.masteredQuizIds, entryId];
  const medalProgress = {
    ...prev.medalProgress,
    cm_quiz_scholar: masteredQuizIds.length,
  };
  const scholarDef = MEDAL_BY_ID.cm_quiz_scholar!;
  const ev = evaluateMedalTier(scholarDef, masteredQuizIds.length);
  const unlockedMedals = { ...prev.unlockedMedals };
  let bonusXp = 45;
  if (ev.earnedTier && tierRankIndex(ev.earnedTier) > tierRankIndex(unlockedMedals.cm_quiz_scholar)) {
    unlockedMedals.cm_quiz_scholar = ev.earnedTier;
    bonusXp += 40;
  }

  const directorXp = Math.min(MAX_DIRECTOR_XP, prev.directorXp + bonusXp);
  const next: PlayerMetaProfile = {
    ...prev,
    directorXp,
    masteredQuizIds,
    medalProgress,
    unlockedMedals,
  };
  const cosmetics = computeUnlockedCosmetics(next);
  next.unlockedThemes = cosmetics.themes;
  next.unlockedEmblems = cosmetics.emblems;

  return {
    profile: next,
    xpGained: directorXp - prev.directorXp,
    alreadyMastered: false,
    scholarTier: unlockedMedals.cm_quiz_scholar ?? null,
  };
}

export function selectProfileCosmetics(
  prev: PlayerMetaProfile,
  patch: { theme?: CleanroomThemeId; emblem?: BannerEmblemId },
): PlayerMetaProfile {
  return {
    ...prev,
    activeTheme:
      patch.theme && prev.unlockedThemes.includes(patch.theme)
        ? patch.theme
        : prev.activeTheme,
    activeEmblem:
      patch.emblem && prev.unlockedEmblems.includes(patch.emblem)
        ? patch.emblem
        : prev.activeEmblem,
  };
}

export function getTopEarnedMedals(
  profile: PlayerMetaProfile,
  limit = 3,
): { def: MedalDefinition; tier: MedalTierRank; value: number }[] {
  const earned: { def: MedalDefinition; tier: MedalTierRank; value: number }[] = [];
  for (const def of MEDAL_CABINET) {
    const tier = profile.unlockedMedals[def.id];
    if (tier) {
      earned.push({
        def,
        tier,
        value: profile.medalProgress[def.id] ?? 0,
      });
    }
  }
  earned.sort((a, b) => {
    const tDiff = tierRankIndex(b.tier) - tierRankIndex(a.tier);
    if (tDiff !== 0) return tDiff;
    return b.value - a.value;
  });
  return earned.slice(0, limit);
}
