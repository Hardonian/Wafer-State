import { computeCampaignScore } from './achievements';
import { createInitialState, evaluateCampus } from './engine';
import { DEFAULT_ENABLED_EXPANSIONS } from './expansions';
import { createInitialStreakState } from './gamification';
import type { GameState } from './types';

export const SAVE_SCHEMA_VERSION = 6;
export const STORAGE_KEY_SAVE = 'wafer_state_save_v5';
export const STORAGE_KEY_BACKUP = 'wafer_state_backup_v5';
export const STORAGE_KEY_PROFILE = 'wafer_state_profile_v5';

export interface DailyLeaderboardEntry {
  dateKey: string;
  seedCode: string;
  score: number;
  status: GameState['status'];
  quarter: number;
  activeNode: GameState['activeNode'];
  yieldPct: number;
  marketShare: number;
  savedAtIso: string;
}

export interface PersistentProfile {
  schemaVersion: number;
  discoveredFabipedia: string[];
  unlockedAchievements: string[];
  dailyScores: DailyLeaderboardEntry[];
  audioMuted: boolean;
  reducedMotionOverride: boolean | null;
  preferredViewMode: '3d' | '2d';
}

export interface SaveEnvelope {
  schemaVersion: number;
  savedAtIso: string;
  state: GameState;
  profile: PersistentProfile;
}

export function createDefaultProfile(): PersistentProfile {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    discoveredFabipedia: [],
    unlockedAchievements: [],
    dailyScores: [],
    audioMuted: true,
    reducedMotionOverride: null,
    preferredViewMode: '3d',
  };
}

/**
 * Deterministic 32-bit FNV-1a hash of the pure simulation state for replay testing.
 */
export function computeStateHash(state: GameState): string {
  const canonical = JSON.stringify({
    seed: state.seed,
    rngState: state.rngState,
    regionId: state.regionId,
    difficulty: state.difficulty,
    challengeMode: state.challengeMode,
    quarter: state.quarter,
    status: state.status,
    cashM: state.cashM,
    rdPoints: state.rdPoints,
    tension: state.tension,
    marketShare: state.marketShare,
    activeNode: state.activeNode,
    unlockedNodes: state.unlockedNodes,
    unlockedTechs: state.unlockedTechs,
    grid: state.grid.map((row) =>
      row.map((t) =>
        t.building ? `${t.building.type}:${t.building.level}:${t.building.health}` : '.',
      ),
    ),
    pendingEvent: state.pendingEvent,
    activeEffects: state.activeEffects.map((e) => `${e.id}:${e.delayQuarters}:${e.remainingQuarters}`),
  });

  let hash = 2166136261 >>> 0;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function serializeSave(state: GameState, profile: PersistentProfile): string {
  const mergedProfile = mergeProfileWithState(profile, state);
  const envelope: SaveEnvelope = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAtIso: new Date().toISOString(),
    state,
    profile: mergedProfile,
  };
  return JSON.stringify(envelope, null, 2);
}

export function mergeProfileWithState(
  profile: PersistentProfile,
  state: GameState,
): PersistentProfile {
  const fabSet = new Set([...profile.discoveredFabipedia, ...state.unlockedFabipedia]);
  const achSet = new Set([...profile.unlockedAchievements, ...state.unlockedAchievements]);

  let dailyScores = [...profile.dailyScores];
  if (state.challengeMode === 'daily_challenge' && state.dailyDateKey) {
    const score = computeCampaignScore(state);
    const existingIdx = dailyScores.findIndex((d) => d.dateKey === state.dailyDateKey);
    const entry: DailyLeaderboardEntry = {
      dateKey: state.dailyDateKey,
      seedCode: state.seedCode,
      score,
      status: state.status,
      quarter: state.quarter,
      activeNode: state.activeNode,
      yieldPct: state.yieldBreakdown.yieldPct,
      marketShare: state.marketShare,
      savedAtIso: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      const prev = dailyScores[existingIdx];
      if (!prev || score >= prev.score) {
        dailyScores[existingIdx] = entry;
      }
    } else {
      dailyScores.unshift(entry);
      dailyScores = dailyScores.slice(0, 14);
    }
  }

  return {
    ...profile,
    schemaVersion: SAVE_SCHEMA_VERSION,
    discoveredFabipedia: Array.from(fabSet),
    unlockedAchievements: Array.from(achSet),
    dailyScores,
  };
}

/**
 * Validates and migrates saves from v1 or v2 into a clean, safe v2 SaveEnvelope.
 */
export function deserializeSave(
  rawJson: string,
): { ok: true; envelope: SaveEnvelope; migrated: boolean } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Save data must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const rawVersion = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1;
  if (rawVersion > SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Save version v${rawVersion} is newer than supported v${SAVE_SCHEMA_VERSION}.`,
    };
  }

  const rawState = (obj.state ?? obj) as Partial<GameState>;
  if (
    !rawState ||
    typeof rawState.regionId !== 'string' ||
    !Array.isArray(rawState.grid) ||
    rawState.grid.length !== 6
  ) {
    return { ok: false, error: 'Save file is missing valid campus grid or region data.' };
  }

  // Construct safe defaults from fresh state and overlay saved fields (v1 -> v2 migration!)
  const baseline = createInitialState({
    regionId: rawState.regionId,
    difficulty: rawState.difficulty ?? 'standard',
    seed: rawState.seed ?? 2026,
    endlessMode: Boolean(rawState.endlessMode),
    challengeMode: rawState.challengeMode ?? 'standard_campaign',
    seedCode: rawState.seedCode,
  });

  const migratedState: GameState = {
    ...baseline,
    ...rawState,
    challengeMode: rawState.challengeMode ?? 'standard_campaign',
    seedCode: rawState.seedCode ?? baseline.seedCode,
    lowestCashM:
      typeof rawState.lowestCashM === 'number' ? rawState.lowestCashM : (rawState.cashM ?? baseline.cashM),
    unlockedAchievements: Array.isArray(rawState.unlockedAchievements)
      ? rawState.unlockedAchievements
      : [],
    recentAchievements: [],
    unlockedFabipedia: Array.isArray(rawState.unlockedFabipedia)
      ? rawState.unlockedFabipedia
      : baseline.unlockedFabipedia,
    recentFabipediaUnlocks: [],
    visualCues: [],
    corps: Array.isArray(rawState.corps) ? rawState.corps : baseline.corps,
    corpDeals: Array.isArray(rawState.corpDeals) ? rawState.corpDeals : [],
    incomingTakeoverBid: rawState.incomingTakeoverBid ?? null,
    suspicion: typeof rawState.suspicion === 'number' ? rawState.suspicion : 0,
    honeytrapQuarters: typeof rawState.honeytrapQuarters === 'number' ? rawState.honeytrapQuarters : 0,
    opsExecuted: typeof rawState.opsExecuted === 'number' ? rawState.opsExecuted : 0,
    defenseTier: rawState.defenseTier ?? 0,
    orbitalLaunches: typeof rawState.orbitalLaunches === 'number' ? rawState.orbitalLaunches : 0,
    orbitalCoreLaunches: typeof rawState.orbitalCoreLaunches === 'number' ? rawState.orbitalCoreLaunches : 0,
    launchWindowCountdown: typeof rawState.launchWindowCountdown === 'number' ? rawState.launchWindowCountdown : 0,
    activeWeather: rawState.activeWeather ?? 'clear',
    characters: Array.isArray(rawState.characters) ? rawState.characters : baseline.characters,
    scientists: Array.isArray(rawState.scientists) ? rawState.scientists : baseline.scientists,
    skus: Array.isArray(rawState.skus) ? rawState.skus : baseline.skus,
    supplyChain: Array.isArray(rawState.supplyChain) ? rawState.supplyChain : baseline.supplyChain,
    supplyBottlenecks: Array.isArray(rawState.supplyBottlenecks) ? rawState.supplyBottlenecks : [],
    logistics: rawState.logistics ?? baseline.logistics,
    auditHeat: typeof rawState.auditHeat === 'number' ? rawState.auditHeat : 0,
    nonPoachQuarters: typeof rawState.nonPoachQuarters === 'number' ? rawState.nonPoachQuarters : 0,
    macro: rawState.macro ?? baseline.macro,
    worldWire: Array.isArray(rawState.worldWire) ? rawState.worldWire : [],
    rivalPriceWarDelta: typeof rawState.rivalPriceWarDelta === 'number' ? rawState.rivalPriceWarDelta : 0,
    scenarioId: rawState.scenarioId,
    quartersLimit: typeof rawState.quartersLimit === 'number' ? rawState.quartersLimit : baseline.quartersLimit,
    chronicle: Array.isArray(rawState.chronicle) ? rawState.chronicle : baseline.chronicle,
    activeModPack: rawState.activeModPack ?? null,
    upcomingCrisis: rawState.upcomingCrisis ?? null,
    bridgeLoanTaken: Boolean(rawState.bridgeLoanTaken),
    bridgeLoanQuartersLeft: typeof rawState.bridgeLoanQuartersLeft === 'number' ? rawState.bridgeLoanQuartersLeft : 0,
    lastTickMs: typeof rawState.lastTickMs === 'number' ? rawState.lastTickMs : 0,
    enabledExpansions: Array.isArray(rawState.enabledExpansions)
      ? rawState.enabledExpansions
      : [...DEFAULT_ENABLED_EXPANSIONS],
    storyFlags: Array.isArray(rawState.storyFlags) ? rawState.storyFlags : [],
    seenStoryBeatIds: Array.isArray(rawState.seenStoryBeatIds) ? rawState.seenStoryBeatIds : [],
    pendingStoryBeatId: typeof rawState.pendingStoryBeatId === 'string' ? rawState.pendingStoryBeatId : null,
    streaks: rawState.streaks
      ? { ...createInitialStreakState(), ...rawState.streaks }
      : createInitialStreakState(),
    lastQuarterTally: rawState.lastQuarterTally ?? null,
    lastRewardCue: null,
    rewardCueSeq: typeof rawState.rewardCueSeq === 'number' ? rawState.rewardCueSeq : 0,
    sideContracts: Array.isArray(rawState.sideContracts) ? rawState.sideContracts : baseline.sideContracts,
    contractsCompleted:
      typeof rawState.contractsCompleted === 'number' ? rawState.contractsCompleted : 0,
    lastContractEraOffered:
      typeof rawState.lastContractEraOffered === 'number' ? rawState.lastContractEraOffered : 1,
    activeMutators: Array.isArray(rawState.activeMutators) ? rawState.activeMutators : [],
    nemesis: rawState.nemesis ?? baseline.nemesis,
  };

  // Re-evaluate live physics to ensure zero stale or NaN values
  const evaluated = evaluateCampus(migratedState);
  migratedState.grid = evaluated.updatedGrid;
  migratedState.resources = evaluated.resources;
  migratedState.yieldBreakdown = evaluated.yieldBreakdown;

  const rawProfile = (obj.profile ?? {}) as Partial<PersistentProfile>;
  const defaultProf = createDefaultProfile();
  const profile: PersistentProfile = mergeProfileWithState(
    {
      ...defaultProf,
      ...rawProfile,
      schemaVersion: SAVE_SCHEMA_VERSION,
      discoveredFabipedia: Array.isArray(rawProfile.discoveredFabipedia)
        ? rawProfile.discoveredFabipedia
        : [],
      unlockedAchievements: Array.isArray(rawProfile.unlockedAchievements)
        ? rawProfile.unlockedAchievements
        : [],
      dailyScores: Array.isArray(rawProfile.dailyScores) ? rawProfile.dailyScores : [],
    },
    migratedState,
  );

  // Also ensure state carries profile's persistent Fabipedia discoveries
  migratedState.unlockedFabipedia = Array.from(
    new Set([...migratedState.unlockedFabipedia, ...profile.discoveredFabipedia]),
  );

  return {
    ok: true,
    migrated: rawVersion < SAVE_SCHEMA_VERSION,
    envelope: {
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAtIso:
        typeof obj.savedAtIso === 'string' ? obj.savedAtIso : new Date().toISOString(),
      state: migratedState,
      profile,
    },
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function saveToStorage(
  storage: StorageLike | null | undefined,
  state: GameState,
  profile: PersistentProfile,
): PersistentProfile {
  const merged = mergeProfileWithState(profile, state);
  if (!storage) return merged;
  try {
    const serialized = serializeSave(state, merged);
    storage.setItem(STORAGE_KEY_SAVE, serialized);
    storage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(merged));
    // Rolling auto-backup at year boundaries (Q1, Q5, Q9...) or right before crisis choices
    if (
      state.quarter <= 1 ||
      state.quarter % 4 === 1 ||
      state.pendingEvent !== null ||
      !storage.getItem(STORAGE_KEY_BACKUP)
    ) {
      storage.setItem(STORAGE_KEY_BACKUP, serialized);
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
  return merged;
}

export function saveBackupSnapshot(
  storage: StorageLike | null | undefined,
  state: GameState,
  profile: PersistentProfile,
): boolean {
  if (!storage) return false;
  try {
    const merged = mergeProfileWithState(profile, state);
    storage.setItem(STORAGE_KEY_BACKUP, serializeSave(state, merged));
    return true;
  } catch {
    return false;
  }
}

export function loadBackupFromStorage(
  storage: StorageLike | null | undefined,
): SaveEnvelope | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY_BACKUP);
    if (!raw) return null;
    const res = deserializeSave(raw);
    return res.ok ? res.envelope : null;
  } catch {
    return null;
  }
}

export function loadProfileFromStorage(
  storage: StorageLike | null | undefined,
): PersistentProfile {
  if (!storage) return createDefaultProfile();
  try {
    const raw = storage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PersistentProfile>;
    return {
      ...createDefaultProfile(),
      ...parsed,
      schemaVersion: SAVE_SCHEMA_VERSION,
    };
  } catch {
    return createDefaultProfile();
  }
}

export function loadSaveFromStorage(
  storage: StorageLike | null | undefined,
): SaveEnvelope | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY_SAVE);
    if (raw) {
      const res = deserializeSave(raw);
      if (res.ok) return res.envelope;
    }
    // Primary save missing or corrupted — recover seamlessly from rolling auto-backup slot
    return loadBackupFromStorage(storage);
  } catch {
    return loadBackupFromStorage(storage);
  }
}
