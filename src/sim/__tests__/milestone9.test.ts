import { describe, expect, it } from 'vitest';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import {
  FABIPEDIA_QUIZ_CARDS,
  validateQuizAnswer,
} from '../../data/fabipediaQuiz';
import {
  CLEAN_BATCH_TARGET_YIELD,
  DIRECTOR_RANKS,
  MAX_DIRECTOR_XP,
  MEDAL_CABINET,
  MUTATOR_LIST,
  type StorageLike,
  acceptContractAction,
  advanceQuarter,
  areMutatorsLeaderboardEligible,
  canToggleMutators,
  computeStreakMultiplier,
  createDefaultMetaProfile,
  createInitialState,
  createInitialStreakState,
  declineContractAction,
  decodeChallengeCode,
  deserializeSave,
  evaluateDailyMedal,
  evaluateMedalTier,
  evaluateNemesisSnapshot,
  evaluateSideContracts,
  generateEraSideContracts,
  getCleanBatchYieldBonusPct,
  getDailySeedChallenge,
  getDirectorRankInfo,
  getMutatorModifiers,
  launchNewSku,
  loadMetaProfileFromStorage,
  migrateMetaProfile,
  placeBuilding,
  recordDailyChallengeBest,
  recordAuditIncident,
  recordQuizMastery,
  recordSkuTapeOutStreak,
  resolveEvent,
  saveMetaProfileToStorage,
  serializeSave,
  createDefaultProfile,
  stepStreaksQuarter,
  syncMetaProfileWithState,
  computeStateHash,
} from '../index';

const baseStep = {
  yieldPct: 85,
  shippedUnits: 10,
  tension: 30,
  prevMarketShare: 10,
  nextMarketShare: 11,
  auditHeat: 10,
  whistleblowerTriggered: false,
  majorDefectScandal: false,
};

describe('Milestone 9: Streak Engine', () => {
  it('increments and resets Clean Batch / Clean Audit / Diplomacy streaks deterministically', () => {
    let s = createInitialStreakState();
    for (let i = 0; i < 4; i++) s = stepStreaksQuarter(s, baseStep);
    expect(s.cleanBatch).toBe(4);
    expect(s.cleanAudit).toBe(4);
    expect(s.diplomacyMomentum).toBe(4);
    expect(getCleanBatchYieldBonusPct(4)).toBeCloseTo(1.6, 2);
    expect(getCleanBatchYieldBonusPct(99)).toBe(2.4);

    s = stepStreaksQuarter(s, { ...baseStep, yieldPct: CLEAN_BATCH_TARGET_YIELD - 1 });
    expect(s.cleanBatch).toBe(0);
    expect(s.bestCleanBatch).toBe(4);
    expect(s.cleanAudit).toBe(5);

    s = stepStreaksQuarter(s, { ...baseStep, whistleblowerTriggered: true });
    expect(s.cleanAudit).toBe(0);
    s = stepStreaksQuarter(s, { ...baseStep, tension: 60 });
    expect(s.diplomacyMomentum).toBe(0);
    expect(recordAuditIncident({ ...s, cleanAudit: 7 }).cleanAudit).toBe(0);
  });

  it('tracks On-Time Tape-Out streaks and bounds the multiplier at 1.5x', () => {
    let s = createInitialStreakState();
    s = recordSkuTapeOutStreak(s, { thermalThrottlePct: 0, overallScore: 8.2 });
    s = recordSkuTapeOutStreak(s, { thermalThrottlePct: 4, overallScore: 7.1 });
    expect(s.onTimeTapeOut).toBe(2);
    s = recordSkuTapeOutStreak(s, { thermalThrottlePct: 22, overallScore: 5 });
    expect(s.onTimeTapeOut).toBe(0);
    expect(s.bestOnTimeTapeOut).toBe(2);
    const huge = {
      ...s,
      cleanBatch: 999,
      onTimeTapeOut: 999,
      cleanAudit: 999,
      diplomacyMomentum: 999,
    };
    expect(computeStreakMultiplier(huge)).toBeLessThanOrEqual(1.5);
    expect(computeStreakMultiplier(createInitialStreakState())).toBe(1);
  });

  it('wires streaks, tally and cues into the live quarter loop', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 909 });
    s = placeBuilding(s, 4, 2, 'cleanroom_hepa').state;
    for (let i = 0; i < 3; i++) {
      if (s.pendingEvent) s = resolveEvent(s, 0).state;
      if (s.pendingStoryBeatId) s = { ...s, pendingStoryBeatId: null };
      s = advanceQuarter(s);
    }
    expect(s.lastQuarterTally).not.toBeNull();
    expect(Number.isFinite(s.lastQuarterTally!.streakMultiplier)).toBe(true);
    expect(s.lastQuarterTally!.rivalRank).toBeGreaterThanOrEqual(1);
    expect(s.nemesis).not.toBeNull();
  });
});

describe('Milestone 9: XP, Rank ladder & Medal Cabinet', () => {
  it('has a 10-tier monotonic rank curve with no NaN / overflow', () => {
    expect(DIRECTOR_RANKS.length).toBe(10);
    expect(DIRECTOR_RANKS[0]!.title).toBe('Lab Intern');
    expect(DIRECTOR_RANKS[9]!.title).toBe('Wafer Legend');
    let prevTier = 0;
    for (let xp = 0; xp <= 20000; xp += 37) {
      const r = getDirectorRankInfo(xp);
      expect(r.tier).toBeGreaterThanOrEqual(prevTier);
      prevTier = r.tier;
      expect(Number.isFinite(r.progressPct)).toBe(true);
    }
    for (let i = 1; i < DIRECTOR_RANKS.length; i++) {
      expect(DIRECTOR_RANKS[i]!.minXp).toBeGreaterThan(DIRECTOR_RANKS[i - 1]!.minXp);
    }
    for (const bad of [NaN, Infinity, -Infinity, -50, 1e15]) {
      const r = getDirectorRankInfo(bad);
      expect(Number.isFinite(r.xp)).toBe(true);
      expect(r.xp).toBeLessThanOrEqual(MAX_DIRECTOR_XP);
    }
  });

  it('defines exactly 36 medals across 6 tracks with strictly increasing tiers', () => {
    expect(MEDAL_CABINET.length).toBe(36);
    const tracks = new Set(MEDAL_CABINET.map((m) => m.track));
    expect(tracks.size).toBe(6);
    for (const m of MEDAL_CABINET) {
      expect(m.tiers[0]).toBeLessThan(m.tiers[1]);
      expect(m.tiers[1]).toBeLessThan(m.tiers[2]);
      expect(m.tiers[2]).toBeLessThan(m.tiers[3]);
      expect(evaluateMedalTier(m, 0).earnedTier).toBeNull();
      expect(evaluateMedalTier(m, m.tiers[3]).earnedTier).toBe('platinum');
      expect(evaluateMedalTier(m, NaN).progressPct).toBe(0);
    }
  });

  it('syncs profile XP monotonically across a live run and survives new games', () => {
    let s = createInitialState({ regionId: 'atlantic-corridor', seed: 31 });
    let meta = createDefaultMetaProfile();
    let prevXp = meta.directorXp;
    const first = syncMetaProfileWithState(meta, s, { newGameStarted: true });
    meta = first.profile;
    expect(meta.gamesPlayed).toBe(1);
    for (let i = 0; i < 6; i++) {
      if (s.pendingEvent) s = resolveEvent(s, 0).state;
      if (s.pendingStoryBeatId) s = { ...s, pendingStoryBeatId: null };
      if (s.status !== 'playing') break;
      s = advanceQuarter(s);
      const r = syncMetaProfileWithState(meta, s, { quartersAdvanced: 1 });
      expect(r.profile.directorXp).toBeGreaterThanOrEqual(prevXp);
      expect(Number.isFinite(r.profile.directorXp)).toBe(true);
      prevXp = r.profile.directorXp;
      meta = r.profile;
    }
    expect(meta.quartersPlayedTotal).toBeGreaterThan(0);
    const fresh = createInitialState({ regionId: 'pacific-island', seed: 32 });
    const after = syncMetaProfileWithState(meta, fresh, { newGameStarted: true });
    expect(after.profile.directorXp).toBeGreaterThanOrEqual(meta.directorXp);
    expect(after.profile.gamesPlayed).toBe(meta.gamesPlayed + 1);
  });

  it('migrates the legacy v5 profile into a clean versioned meta profile without touching saves', () => {
    const legacy = {
      ...createDefaultProfile(),
      discoveredFabipedia: ['bldg_litho_bay', 'tech_murphy_yield'],
      unlockedAchievements: ['first_clean_batch'],
    };
    const meta = migrateMetaProfile(null, legacy);
    expect(meta.schemaVersion).toBe(1);
    expect(meta.discoveredFabipedia.length).toBe(2);
    expect(meta.directorXp).toBeGreaterThan(0);

    const garbage = migrateMetaProfile({ directorXp: 'x', medalProgress: { nope: 5 }, gamesWon: -4 });
    expect(garbage.directorXp).toBe(0);
    expect(garbage.gamesWon).toBe(0);
    expect(garbage.unlockedThemes).toContain('cyan_prime');

    const map = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    };
    saveMetaProfileToStorage(storage, { ...meta, directorXp: 777 });
    expect(loadMetaProfileFromStorage(storage).directorXp).toBe(777);
    map.set('wafer_state_meta_profile_v1', '{broken');
    expect(loadMetaProfileFromStorage(storage).directorXp).toBe(0);

    // Existing campaign save envelope still round-trips (v1-v5 migration untouched)
    const state = createInitialState({ regionId: 'pacific-island', seedCode: 'WFR-M9-SAVE' });
    const loaded = deserializeSave(serializeSave(state, createDefaultProfile()));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(computeStateHash(loaded.envelope.state)).toBe(computeStateHash(state));
  });
});

describe('Milestone 9: Contracts, Daily Seed & Mutators', () => {
  it('generates deterministic contracts and conserves payouts (complete at most once, decline is free)', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 404 });
    const offers = generateEraSideContracts(s, 1);
    const again = generateEraSideContracts(s, 1);
    expect(offers.map((c) => c.id)).toEqual(again.map((c) => c.id));
    expect(offers.length).toBeGreaterThanOrEqual(1);
    expect(offers.length).toBeLessThanOrEqual(2);

    // Declined contract: zero cash/tension penalty
    const decl = declineContractAction(s, s.sideContracts![0]!.id);
    expect(decl.ok).toBe(true);
    expect(decl.state.cashM).toBe(s.cashM);
    expect(decl.state.tension).toBe(s.tension);

    // Force an instant-completion contract and verify single payout
    s = { ...s, cashM: 100 };
    const forced = {
      ...offers[0]!,
      kind: 'cleanroom_standard' as const,
      status: 'offered' as const,
      progress: 0,
      target: 1,
      reward: { cashM: 25 },
    };
    s = { ...s, sideContracts: [forced] };
    const acc = acceptContractAction(s, forced.id);
    expect(acc.ok).toBe(true);
    expect(acc.completedImmediately).toBe(true);
    expect(acc.state.cashM).toBe(125);
    expect(acc.state.contractsCompleted).toBe(1);
    const second = evaluateSideContracts(acc.state, { quarterTick: true });
    expect(second.completedNow.length).toBe(0);
    expect(second.cashDeltaM).toBe(0);
  });

  it('is deterministic for the UTC Daily Seed and round-trips Challenge Codes', () => {
    const a = getDailySeedChallenge(new Date('2026-12-24T01:00:00Z'));
    const b = getDailySeedChallenge(new Date('2026-12-24T23:59:00Z'));
    expect(a).toEqual(b);
    expect(a.mutators.length).toBeGreaterThanOrEqual(1);
    expect(a.mutators).not.toContain('golden_cleanroom');
    expect(a.thresholds.bronze).toBeLessThan(a.thresholds.silver);
    expect(a.thresholds.silver).toBeLessThan(a.thresholds.gold);
    expect(evaluateDailyMedal(a.thresholds.gold, a.thresholds)).toBe('gold');
    expect(evaluateDailyMedal(1, a.thresholds)).toBe('none');

    const decoded = decodeChallengeCode(a.challengeCode);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.regionId).toBe(a.regionId);
      expect(decoded.mutators.sort()).toEqual([...a.mutators].sort());
      expect(decoded.dateKey).toBe(a.dateKey);
    }
    const tampered = a.challengeCode.replace(/.$/, (c) => (c === '0' ? '1' : '0'));
    expect(decodeChallengeCode(tampered).ok).toBe(false);
    expect(decodeChallengeCode('nonsense').ok).toBe(false);

    // 30-day personal-best history cap
    let hist: ReturnType<typeof recordDailyChallengeBest> = [];
    for (let d = 1; d <= 40; d++) {
      const dateKey = `2026-10-${String(d).padStart(2, '0')}`;
      hist = recordDailyChallengeBest(hist, {
        dateKey,
        seedCode: `DAILY-${dateKey}`,
        challengeCode: '',
        regionId: 'pacific-island',
        mutators: [],
        score: d * 10,
        medal: 'none',
        activeNode: '28nm',
        yieldPct: 70,
        quarters: 10,
        savedAtIso: '2026-12-24T00:00:00Z',
      });
    }
    expect(hist.length).toBe(30);
  });

  it('applies all 6 mutator rules and leaves default state unchanged', () => {
    expect(MUTATOR_LIST.length).toBe(6);
    const none = getMutatorModifiers([]);
    expect(none.grantCashMultiplier).toBe(1);
    expect(none.skuTapeOutCostM).toBe(18);

    const plain = createInitialState({ regionId: 'pacific-island', seed: 12 });
    const lean = createInitialState({ regionId: 'pacific-island', seed: 12, mutators: ['lean_bootstrapper'] });
    expect(lean.cashM).toBeLessThan(plain.cashM);
    const leanSku = launchNewSku({ ...lean, cashM: 100 }, { computeClass: 'desktop_server_cpu' });
    expect(leanSku.ok).toBe(true);
    expect(leanSku.state.cashM).toBeCloseTo(92, 1);

    const cold = createInitialState({ regionId: 'atlantic-corridor', seed: 12, mutators: ['silicon_cold_war'] });
    expect(cold.tension).toBeGreaterThanOrEqual(32);
    expect(getMutatorModifiers(['silicon_cold_war']).defenseContractMultiplier).toBe(1.75);

    const golden = createInitialState({ regionId: 'pacific-island', seed: 12, mutators: ['golden_cleanroom'] });
    expect(golden.yieldBreakdown.yieldPct).toBeGreaterThan(plain.yieldBreakdown.yieldPct);
    expect(areMutatorsLeaderboardEligible(['golden_cleanroom'])).toBe(false);
    expect(areMutatorsLeaderboardEligible(['double_speed_rd'])).toBe(true);

    const fastRd = createInitialState({ regionId: 'pacific-island', seed: 12, mutators: ['double_speed_rd'] });
    expect(fastRd.resources.rdPerQuarter).toBeGreaterThan(plain.resources.rdPerQuarter);

    expect(getMutatorModifiers(['hyper_subsidy_era']).grantCashMultiplier).toBe(2);
    expect(getMutatorModifiers(['solar_storm_decade']).solarHazardWeightMultiplier).toBeGreaterThan(1);

    expect(canToggleMutators('cozy', 0)).toBe(true);
    expect(canToggleMutators('standard', 0)).toBe(false);
    expect(canToggleMutators('mogul', 1)).toBe(true);

    // Mutated runs stay finite & terminate
    let s = cold;
    for (let i = 0; i < 12 && s.status === 'playing'; i++) {
      if (s.pendingEvent) s = resolveEvent(s, 0).state;
      if (s.pendingStoryBeatId) s = { ...s, pendingStoryBeatId: null };
      s = advanceQuarter(s);
      expect(Number.isFinite(s.cashM)).toBe(true);
      expect(s.tension).toBeGreaterThanOrEqual(32);
    }
  });

  it('flags lead flips in the Nemesis tracker', () => {
    const s = createInitialState({ regionId: 'pacific-island', seed: 5 });
    const mk = (share: number, node: typeof s.activeNode, prev: ReturnType<typeof evaluateNemesisSnapshot>) =>
      evaluateNemesisSnapshot({
        quarter: 5,
        playerMarketShare: share,
        playerNode: node,
        playerValuationM: 400,
        skus: s.skus,
        corps: s.corps,
        prevNemesis: prev,
      });
    const low = mk(2, '28nm', null)!;
    const high = mk(60, '1.4nm', { ...low, overallLeader: 'nemesis' })!;
    expect(high.overallLeader).toBe('player');
    expect(high.flipKind).toBe('overtake');
    expect(high.bannerHeadline).toMatch(/OVERTAKE/);
  });
});

describe('Milestone 9: Fabipedia Quick Quiz', () => {
  it('has one valid grounded card per Fabipedia entry and validates answers', () => {
    expect(FABIPEDIA_QUIZ_CARDS.length).toBe(FABIPEDIA_ENTRIES.length);
    const seen = new Set<string>();
    for (const c of FABIPEDIA_QUIZ_CARDS) {
      expect(FABIPEDIA_BY_ID[c.entryId]).toBeDefined();
      expect(seen.has(c.entryId)).toBe(false);
      seen.add(c.entryId);
      expect(c.options.length).toBe(3);
      expect(new Set(c.options).size).toBe(3);
      expect([0, 1, 2]).toContain(c.correctIndex);
      expect(validateQuizAnswer(c.entryId, c.correctIndex).correct).toBe(true);
      expect(validateQuizAnswer(c.entryId, (c.correctIndex + 1) % 3).correct).toBe(false);
    }
    expect(validateQuizAnswer('nope', 0).found).toBe(false);
  });

  it('awards Director XP once per mastered quiz and advances the Scholar medal', () => {
    let meta = createDefaultMetaProfile();
    const r1 = recordQuizMastery(meta, 'bldg_litho_bay');
    expect(r1.xpGained).toBeGreaterThanOrEqual(45);
    expect(r1.scholarTier).toBe('bronze');
    meta = r1.profile;
    const r2 = recordQuizMastery(meta, 'bldg_litho_bay');
    expect(r2.alreadyMastered).toBe(true);
    expect(r2.xpGained).toBe(0);
    expect(meta.unlockedEmblems).toContain('scholar_crest');
  });
});
