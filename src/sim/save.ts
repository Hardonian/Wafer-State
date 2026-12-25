import { SCENARIO_BY_ID } from '../data/campaigns';
import { computeCampaignScore } from './achievements';
import { DIFFICULTIES } from './balance';
import { BUILDINGS } from './buildings';
import { CHALLENGE_MODES, getDailyChallengeSpec } from './challenges';
import { createInitialState, evaluateCampus } from './engine';
import { DEFAULT_ENABLED_EXPANSIONS } from './expansions';
import { createInitialStreakState } from './gamification';
import { hasForbiddenObjectKeys } from './mods';
import { areMutatorsLeaderboardEligible } from './mutators';
import { REGIONS } from './regions';
import { TECH_BY_ID } from './techTree';
import type { GameState, GridTile } from './types';
import { GRID_COLS, GRID_ROWS } from './types';
import { NODE_ORDER, PROCESS_NODES } from './yieldPhysics';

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

export function isRunCompetitiveLeaderboardEligible(state: GameState): boolean {
  if (state.leaderboardDisqualified) return false;
  if (state.difficulty === 'cozy') return false;
  if (state.activeModPack) return false;
  if (!areMutatorsLeaderboardEligible(state.activeMutators ?? [])) return false;
  if (state.challengeMode === 'daily_challenge' && state.dailyDateKey) {
    const expected = getDailyChallengeSpec(new Date(`${state.dailyDateKey}T12:00:00Z`));
    if (
      state.seedCode !== expected.seedCode ||
      state.regionId !== expected.regionId ||
      state.difficulty !== expected.difficulty
    ) {
      return false;
    }
  }
  return true;
}

export function mergeProfileWithState(
  profile: PersistentProfile,
  state: GameState,
): PersistentProfile {
  const fabSet = new Set([...profile.discoveredFabipedia, ...state.unlockedFabipedia]);
  const achSet = new Set([...profile.unlockedAchievements, ...state.unlockedAchievements]);

  let dailyScores = [...profile.dailyScores];
  if (
    state.challengeMode === 'daily_challenge' &&
    state.dailyDateKey &&
    isRunCompetitiveLeaderboardEligible(state)
  ) {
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

const VALID_PAD_BONUSES = new Set<GridTile['padBonus']>([
  'none',
  'geothermal_cool',
  'aquifer',
  'grid_trunk',
  'clean_foundation',
]);

function safeNum(v: unknown, fallback: number, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Validates and migrates saves from v1..v5 into a clean, safe v6 SaveEnvelope.
 * Rejects future timestamps, prototype-pollution keys, invalid versions, and out-of-order tech tampering.
 */
export function deserializeSave(
  rawJson: string,
): { ok: true; envelope: SaveEnvelope; migrated: boolean } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return { ok: false, error: 'Empty save payload.' };
  }
  if (rawJson.length > 1_500_000) {
    return { ok: false, error: 'Save payload exceeds 1.5 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Save data must be a JSON object.' };
  }

  if (hasForbiddenObjectKeys(parsed)) {
    return {
      ok: false,
      error: 'Blocked unsafe prototype-pollution key (__proto__, constructor, or prototype).',
    };
  }

  const obj = parsed as Record<string, unknown>;
  let rawVersion = 1;
  if (obj.schemaVersion !== undefined) {
    if (
      typeof obj.schemaVersion !== 'number' ||
      !Number.isInteger(obj.schemaVersion) ||
      obj.schemaVersion < 1
    ) {
      return { ok: false, error: 'Invalid save schemaVersion.' };
    }
    rawVersion = obj.schemaVersion;
  }
  if (rawVersion > SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Save version v${rawVersion} is newer than supported v${SAVE_SCHEMA_VERSION}.`,
    };
  }

  // Validate timestamp if present (reject unparseable or future timestamps beyond 5-minute clock skew)
  if (obj.savedAtIso !== undefined) {
    if (typeof obj.savedAtIso !== 'string') {
      return { ok: false, error: 'Invalid savedAtIso timestamp type.' };
    }
    const ts = Date.parse(obj.savedAtIso);
    if (Number.isNaN(ts) || ts > Date.now() + 5 * 60 * 1000) {
      return { ok: false, error: 'Save timestamp is invalid or in the future.' };
    }
  }

  const rawState = (obj.state ?? obj) as Partial<GameState>;
  if (
    !rawState ||
    typeof rawState !== 'object' ||
    typeof rawState.regionId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(REGIONS, rawState.regionId) ||
    !Array.isArray(rawState.grid) ||
    rawState.grid.length !== GRID_ROWS
  ) {
    return { ok: false, error: 'Save file is missing valid campus grid or region data.' };
  }

  for (let y = 0; y < GRID_ROWS; y++) {
    const row = rawState.grid[y];
    if (!Array.isArray(row) || row.length !== GRID_COLS) {
      return { ok: false, error: 'Save file has malformed campus grid row.' };
    }
    for (let x = 0; x < GRID_COLS; x++) {
      const cell = row[x];
      if (!cell || typeof cell !== 'object') {
        return { ok: false, error: 'Save file has malformed grid cell.' };
      }
      if (cell.building !== null && cell.building !== undefined) {
        if (
          typeof cell.building !== 'object' ||
          typeof cell.building.type !== 'string' ||
          !Object.prototype.hasOwnProperty.call(BUILDINGS, cell.building.type) ||
          (cell.building.level !== 1 && cell.building.level !== 2 && cell.building.level !== 3)
        ) {
          return { ok: false, error: 'Save file contains invalid building type or tier.' };
        }
      }
    }
  }

  if (
    rawState.difficulty !== undefined &&
    (typeof rawState.difficulty !== 'string' ||
      !Object.prototype.hasOwnProperty.call(DIFFICULTIES, rawState.difficulty))
  ) {
    return { ok: false, error: 'Save file contains invalid difficulty.' };
  }
  if (
    rawState.challengeMode !== undefined &&
    (typeof rawState.challengeMode !== 'string' ||
      !Object.prototype.hasOwnProperty.call(CHALLENGE_MODES, rawState.challengeMode))
  ) {
    return { ok: false, error: 'Save file contains invalid challengeMode.' };
  }
  if (
    rawState.activeNode !== undefined &&
    (typeof rawState.activeNode !== 'string' ||
      !Object.prototype.hasOwnProperty.call(PROCESS_NODES, rawState.activeNode))
  ) {
    return { ok: false, error: 'Save file contains invalid process node.' };
  }

  // Validate unlockedTechs: reject unknown techs or out-of-order tech unlocks missing prerequisites
  const scenarioPreUnlocked = new Set<string>(
    rawState.scenarioId && Object.prototype.hasOwnProperty.call(SCENARIO_BY_ID, rawState.scenarioId)
      ? (SCENARIO_BY_ID[rawState.scenarioId]?.startingOverrides.unlockedTechs ?? [])
      : [],
  );
  if (rawState.unlockedTechs !== undefined) {
    if (!Array.isArray(rawState.unlockedTechs)) {
      return { ok: false, error: 'Save unlockedTechs must be an array.' };
    }
    const techSet = new Set<string>();
    for (const tid of rawState.unlockedTechs) {
      if (typeof tid !== 'string' || !Object.prototype.hasOwnProperty.call(TECH_BY_ID, tid)) {
        return { ok: false, error: `Save contains unknown tech "${String(tid)}".` };
      }
      techSet.add(tid);
    }
    for (const tid of techSet) {
      if (scenarioPreUnlocked.has(tid)) continue;
      const spec = TECH_BY_ID[tid]!;
      if (spec.prerequisites.some((p) => !techSet.has(p))) {
        return { ok: false, error: `Out-of-order tech unlock detected for "${tid}".` };
      }
    }
  }

  // Construct safe defaults from fresh state and overlay saved fields (v1..v5 -> v6 migration!)
  const baseline = createInitialState({
    regionId: rawState.regionId,
    difficulty: rawState.difficulty ?? 'standard',
    seed: rawState.seed ?? 2026,
    endlessMode: Boolean(rawState.endlessMode),
    challengeMode: rawState.challengeMode ?? 'standard_campaign',
    seedCode: typeof rawState.seedCode === 'string' ? rawState.seedCode : undefined,
    scenarioId:
      rawState.scenarioId && Object.prototype.hasOwnProperty.call(SCENARIO_BY_ID, rawState.scenarioId)
        ? rawState.scenarioId
        : undefined,
    enabledExpansions: Array.isArray(rawState.enabledExpansions)
      ? rawState.enabledExpansions
      : undefined,
  });

  // Sanitize grid cells & pad bonuses cleanly
  const cleanGrid: GridTile[][] = rawState.grid.map((row, y) =>
    row.map((cell, x) => ({
      x,
      y,
      padBonus: VALID_PAD_BONUSES.has(cell.padBonus) ? cell.padBonus : 'none',
      building: cell.building
        ? {
            id: typeof cell.building.id === 'string' ? cell.building.id : `b_${y * 8 + x + 1}`,
            type: cell.building.type,
            level: cell.building.level,
            x,
            y,
            builtQuarter: safeNum(cell.building.builtQuarter, 1, 1, 9999),
            health:
              cell.building.health === 'critical' || cell.building.health === 'strained'
                ? cell.building.health
                : 'optimal',
            adjacencyBonus: safeNum(cell.building.adjacencyBonus, 0, 0, 1),
            investedCostM:
              typeof cell.building.investedCostM === 'number' && Number.isFinite(cell.building.investedCostM)
                ? Math.max(0, cell.building.investedCostM)
                : undefined,
          }
        : null,
    })),
  );

  const safeCash = safeNum(rawState.cashM, baseline.cashM, -10_000, 1_000_000);
  const safeActiveMutators = Array.isArray(rawState.activeMutators) ? rawState.activeMutators : [];
  const stickyDisqualified =
    Boolean(rawState.leaderboardDisqualified) ||
    (rawState.difficulty ?? baseline.difficulty) === 'cozy' ||
    Boolean(rawState.activeModPack) ||
    !areMutatorsLeaderboardEligible(safeActiveMutators);

  const unlockedTechs = Array.isArray(rawState.unlockedTechs)
    ? Array.from(new Set(rawState.unlockedTechs))
    : baseline.unlockedTechs;
  const derivedUnlockedNodes = new Set(baseline.unlockedNodes);
  for (const tid of unlockedTechs) {
    const uNode = TECH_BY_ID[tid]?.unlocksNode;
    if (uNode) derivedUnlockedNodes.add(uNode);
  }
  if (Array.isArray(rawState.unlockedNodes)) {
    for (const n of rawState.unlockedNodes) {
      if (typeof n === 'string' && Object.prototype.hasOwnProperty.call(PROCESS_NODES, n)) {
        derivedUnlockedNodes.add(n);
      }
    }
  }
  const cleanUnlockedNodes = Array.from(derivedUnlockedNodes).sort(
    (a, b) => NODE_ORDER.indexOf(a) - NODE_ORDER.indexOf(b),
  );
  const desiredActiveNode = rawState.activeNode ?? baseline.activeNode;
  if (!cleanUnlockedNodes.includes(desiredActiveNode)) {
    return { ok: false, error: `Active node ${desiredActiveNode} is not unlocked.` };
  }

  const migratedState: GameState = {
    ...baseline,
    ...rawState,
    grid: cleanGrid,
    quarter: Math.floor(safeNum(rawState.quarter, baseline.quarter, 1, 9999)),
    cashM: safeCash,
    rdPoints: safeNum(rawState.rdPoints, baseline.rdPoints, 0, 1_000_000),
    tension: safeNum(rawState.tension, baseline.tension, 0, 100),
    marketShare: safeNum(rawState.marketShare, baseline.marketShare, 1, 95),
    activeNode: desiredActiveNode,
    unlockedNodes: cleanUnlockedNodes,
    unlockedTechs,
    challengeMode: rawState.challengeMode ?? 'standard_campaign',
    seedCode: typeof rawState.seedCode === 'string' ? rawState.seedCode : baseline.seedCode,
    lowestCashM: safeNum(rawState.lowestCashM, safeCash, -10_000, 1_000_000),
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
    suspicion: safeNum(rawState.suspicion, 0, 0, 100),
    honeytrapQuarters: Math.floor(safeNum(rawState.honeytrapQuarters, 0, 0, 99)),
    opsExecuted: Math.floor(safeNum(rawState.opsExecuted, 0, 0, 100_000)),
    defenseTier:
      rawState.defenseTier === 0 ||
      rawState.defenseTier === 1 ||
      rawState.defenseTier === 2 ||
      rawState.defenseTier === 3
        ? rawState.defenseTier
        : 0,
    orbitalLaunches: Math.floor(safeNum(rawState.orbitalLaunches, 0, 0, 10_000)),
    orbitalCoreLaunches: Math.floor(safeNum(rawState.orbitalCoreLaunches, 0, 0, 10_000)),
    launchWindowCountdown: Math.floor(safeNum(rawState.launchWindowCountdown, 0, 0, 99)),
    activeWeather:
      rawState.activeWeather === 'typhoon' ||
      rawState.activeWeather === 'quake' ||
      rawState.activeWeather === 'brownout'
        ? rawState.activeWeather
        : 'clear',
    characters: Array.isArray(rawState.characters) ? rawState.characters : baseline.characters,
    scientists: Array.isArray(rawState.scientists) ? rawState.scientists : baseline.scientists,
    skus: Array.isArray(rawState.skus) ? rawState.skus : baseline.skus,
    supplyChain: Array.isArray(rawState.supplyChain) ? rawState.supplyChain : baseline.supplyChain,
    supplyBottlenecks: Array.isArray(rawState.supplyBottlenecks) ? rawState.supplyBottlenecks : [],
    logistics: rawState.logistics ?? baseline.logistics,
    auditHeat: safeNum(rawState.auditHeat, 0, 0, 100),
    nonPoachQuarters: Math.floor(safeNum(rawState.nonPoachQuarters, 0, 0, 99)),
    macro: rawState.macro ?? baseline.macro,
    worldWire: Array.isArray(rawState.worldWire) ? rawState.worldWire : [],
    rivalPriceWarDelta: safeNum(rawState.rivalPriceWarDelta, 0, -0.5, 0.5),
    scenarioId:
      rawState.scenarioId && Object.prototype.hasOwnProperty.call(SCENARIO_BY_ID, rawState.scenarioId)
        ? rawState.scenarioId
        : undefined,
    quartersLimit: Math.floor(safeNum(rawState.quartersLimit, baseline.quartersLimit, 4, 240)),
    chronicle: Array.isArray(rawState.chronicle) ? rawState.chronicle : baseline.chronicle,
    activeModPack: rawState.activeModPack ?? null,
    upcomingCrisis: rawState.upcomingCrisis ?? null,
    bridgeLoanTaken: Boolean(rawState.bridgeLoanTaken),
    bridgeLoanQuartersLeft: Math.floor(safeNum(rawState.bridgeLoanQuartersLeft, 0, 0, 24)),
    lastTickMs: safeNum(rawState.lastTickMs, 0, 0, 60_000),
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
    rewardCueSeq: Math.floor(safeNum(rawState.rewardCueSeq, 0, 0, 1_000_000)),
    sideContracts: Array.isArray(rawState.sideContracts) ? rawState.sideContracts : baseline.sideContracts,
    contractsCompleted: Math.floor(safeNum(rawState.contractsCompleted, 0, 0, 100_000)),
    lastContractEraOffered: Math.floor(safeNum(rawState.lastContractEraOffered, 1, 1, 999)),
    activeMutators: safeActiveMutators,
    nemesis: rawState.nemesis ?? baseline.nemesis,
    leaderboardDisqualified: stickyDisqualified,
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
