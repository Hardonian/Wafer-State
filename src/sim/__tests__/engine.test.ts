import { describe, expect, it } from 'vitest';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import {
  ACHIEVEMENTS,
  BUILDINGS,
  GAME_EVENTS,
  REGION_LIST,
  TECH_TREE,
  advanceMultipleQuarters,
  advanceQuarter,
  computeStateHash,
  computeYieldBreakdown,
  createDefaultProfile,
  createInitialState,
  demolishBuilding,
  deserializeSave,
  enableEndlessMode,
  evaluateAchievements,
  evaluateCampus,
  getDailyChallengeSpec,
  murphyPoissonYield,
  placeBuilding,
  researchTech,
  resolveEvent,
  selectActiveNode,
  serializeSave,
  upgradeBuilding,
} from '../index';

describe('Murphy-Poisson Yield Physics', () => {
  it('is strictly monotonic with defect density and stays bounded with zero NaN', () => {
    const lowD = murphyPoissonYield(0.15, 1.0);
    const midD = murphyPoissonYield(0.5, 1.0);
    const highD = murphyPoissonYield(1.4, 1.0);
    expect(lowD).toBeGreaterThan(midD);
    expect(midD).toBeGreaterThan(highD);
    expect(Number.isFinite(murphyPoissonYield(0, 1.0))).toBe(true);
    expect(Number.isFinite(murphyPoissonYield(NaN, 1.0))).toBe(true);
    expect(murphyPoissonYield(999, 2)).toBeGreaterThanOrEqual(0.03);
  });

  it('improves monotonically with cleanroom, cooling, UPW, metrology, and talent', () => {
    const base = {
      node: '7nm' as const,
      cleanroomScore: 45,
      thermalMarginRatio: 0.85,
      upwAdequacyRatio: 0.85,
      powerAdequacyRatio: 1.0,
      metrologyCoverage: 0.2,
      talentSkill: 50,
      quartersOnNode: 1,
      maturityRateMultiplier: 1,
      regionDefectMultiplier: 1,
      techDefectMultiplier: 1,
      eventDefectMultiplier: 1,
      adjacencyYieldBonus: 0,
    };
    const baseY = computeYieldBreakdown(base).yieldPct;
    expect(computeYieldBreakdown({ ...base, cleanroomScore: 80 }).yieldPct).toBeGreaterThan(baseY);
    expect(computeYieldBreakdown({ ...base, thermalMarginRatio: 1.2 }).yieldPct).toBeGreaterThan(baseY);
    expect(computeYieldBreakdown({ ...base, upwAdequacyRatio: 1.2 }).yieldPct).toBeGreaterThan(baseY);
    expect(computeYieldBreakdown({ ...base, metrologyCoverage: 1.0 }).yieldPct).toBeGreaterThan(baseY);
    expect(computeYieldBreakdown({ ...base, talentSkill: 90 }).yieldPct).toBeGreaterThan(baseY);
    expect(computeYieldBreakdown({ ...base, quartersOnNode: 8 }).yieldPct).toBeGreaterThan(baseY);
  });
});

describe('Resource Coupling, Buildings & Tech Tree', () => {
  it('couples building placement, adjacency, upgrades, demolition, and Fabipedia unlocks', () => {
    const s0 = createInitialState({ regionId: 'pacific-island', seed: 42 });
    expect(s0.unlockedFabipedia).not.toContain('bldg_cleanroom_hepa');

    const placed = placeBuilding(s0, 4, 2, 'cleanroom_hepa');
    expect(placed.ok).toBe(true);
    expect(placed.state.unlockedFabipedia).toContain('bldg_cleanroom_hepa');
    expect(placed.state.resources.cleanroomScore).toBeGreaterThan(s0.resources.cleanroomScore);
    expect(placed.state.yieldBreakdown.yieldPct).toBeGreaterThan(s0.yieldBreakdown.yieldPct);

    const upg = upgradeBuilding(placed.state, 4, 2);
    expect(upg.ok).toBe(true);
    expect(upg.state.grid[2]?.[4]?.building?.level).toBe(2);

    const upg3 = upgradeBuilding(upg.state, 4, 2);
    expect(upg3.ok).toBe(true);
    expect(upg3.state.unlockedAchievements).toContain('master_architect');

    const dem = demolishBuilding(upg3.state, 4, 2);
    expect(dem.ok).toBe(true);
    expect(dem.state.grid[2]?.[4]?.building).toBeNull();
    expect(dem.state.cashM).toBeGreaterThan(upg3.state.cashM);
  });

  it('enforces tech prerequisites and R&D costs strictly', () => {
    let s = createInitialState({ regionId: 'atlantic-corridor', seed: 100 });
    // Cannot jump straight to 7nm without 14nm
    const blocked = researchTech({ ...s, rdPoints: 500 }, 'node_7nm');
    expect(blocked.ok).toBe(false);

    // Unlock 14nm first
    const r14 = researchTech({ ...s, rdPoints: 500 }, 'node_14nm');
    expect(r14.ok).toBe(true);
    expect(r14.state.unlockedNodes).toContain('14nm');
    expect(r14.state.activeNode).toBe('14nm');

    // Now 7nm succeeds
    const r7 = researchTech(r14.state, 'node_7nm');
    expect(r7.ok).toBe(true);
    expect(r7.state.unlockedNodes).toContain('7nm');

    // Can switch back to 28nm safely
    const sw = selectActiveNode(r7.state, '28nm');
    expect(sw.ok).toBe(true);
    expect(sw.state.activeNode).toBe('28nm');
  });

  it('links every building, region, tech, and event to a valid Fabipedia entry (56 total)', () => {
    expect(FABIPEDIA_ENTRIES.length).toBe(56);
    for (const b of Object.values(BUILDINGS)) {
      expect(FABIPEDIA_BY_ID[b.fabipediaId]).toBeDefined();
    }
    for (const r of REGION_LIST) {
      expect(FABIPEDIA_BY_ID[r.fabipediaId]).toBeDefined();
    }
    for (const t of TECH_TREE) {
      expect(FABIPEDIA_BY_ID[t.fabipediaId]).toBeDefined();
    }
    for (const e of GAME_EVENTS) {
      expect(FABIPEDIA_BY_ID[e.fabipediaId]).toBeDefined();
    }
  });
});

describe('Events, Determinism, Win/Loss & Endless Mode', () => {
  it('produces identical state hashes across identical seeds and move sequences', () => {
    const runSequence = () => {
      let s = createInitialState({ regionId: 'desert-subsidy', seedCode: 'WFR-2026-A7' });
      s = placeBuilding(s, 4, 2, 'cleanroom_hepa').state;
      s = placeBuilding(s, 1, 4, 'upw_plant').state;
      for (let i = 0; i < 8; i++) {
        if (s.pendingEvent) s = resolveEvent(s, 0).state;
        s = advanceQuarter(s);
      }
      return computeStateHash(s);
    };
    expect(runSequence()).toBe(runSequence());
  });

  it('resolves events with immediate and delayed effects', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 77 });
    s = {
      ...s,
      pendingEvent: { eventId: 'super_typhoon', quarter: 4 },
    };
    const res = resolveEvent(s, 0);
    expect(res.ok).toBe(true);
    expect(res.state.pendingEvent).toBeNull();
    expect(res.state.activeEffects.length).toBe(1);
    expect(res.state.activeEffects[0]?.delayQuarters).toBe(1);
    expect(res.state.unlockedFabipedia).toContain('event_grid_stability');

    // Advancing 1 quarter activates the delayed effect
    const next = advanceQuarter(res.state);
    expect(next.activeEffects[0]?.delayQuarters).toBe(0);
  });

  it('detects Victory, Embargo Defeat, Bankruptcy Defeat, Timeout, and Endless Sandbox', () => {
    // Victory
    let sWin = createInitialState({ regionId: 'northern-hydro', seed: 11 });
    sWin = {
      ...sWin,
      cashM: 900,
      activeNode: '2nm',
      unlockedNodes: ['28nm', '14nm', '7nm', '5nm', '3nm', '2nm'],
      marketShare: 46,
      unlockedTechs: [
        'ultrapure_reclaim',
        'iso1_airflow',
        'cryo_cooling',
        'euv_pellicles',
        'ai_metrology',
        'chiplet_3d',
        'talent_visas',
        'grid_microturbine',
      ],
      nodeQuartersOnCurrent: 8,
    };
    sWin = placeBuilding(sWin, 4, 2, 'cleanroom_hepa').state;
    sWin = placeBuilding(sWin, 4, 1, 'cleanroom_hepa').state;
    sWin = placeBuilding(sWin, 5, 2, 'metrology_lab').state;
    sWin = placeBuilding(sWin, 5, 3, 'cooling_tower').state;
    sWin = placeBuilding(sWin, 1, 4, 'upw_plant').state;
    sWin = placeBuilding(sWin, 6, 3, 'power_substation').state;
    sWin = placeBuilding(sWin, 3, 1, 'litho_bay').state;
    sWin = placeBuilding(sWin, 2, 1, 'packaging_fab').state;
    const afterWin = advanceQuarter(sWin);
    expect(afterWin.status).toBe('won');
    expect(afterWin.unlockedAchievements).toContain('zero_borrowing_run');

    // Endless continues playing cleanly
    const endless = enableEndlessMode(afterWin);
    expect(endless.status).toBe('playing');
    expect(endless.endlessMode).toBe(true);

    // Timeout loss after Quarter 40
    const sTimeout = createInitialState({ regionId: 'pacific-island', seed: 14 });
    const afterTimeout = advanceQuarter({ ...sTimeout, quarter: 40 });
    expect(afterTimeout.status).toBe('lost_timeout');

    // Embargo loss
    const sEmbargo = createInitialState({ regionId: 'pacific-island', seed: 12 });
    const afterEmbargo = advanceQuarter({ ...sEmbargo, tension: 99.8 });
    expect(afterEmbargo.status).toBe('lost_embargo');

    // Bankruptcy loss
    const sBankrupt = createInitialState({ regionId: 'pacific-island', difficulty: 'mogul', seed: 13 });
    const afterBankrupt = advanceQuarter({ ...sBankrupt, cashM: -50 });
    expect(afterBankrupt.status).toBe('lost_bankrupt');

    // Advance multiple quarters stops on events
    const multi = advanceMultipleQuarters(sEmbargo, 4);
    expect(multi.quartersAdvanced).toBeGreaterThanOrEqual(1);
    expect(multi.quartersAdvanced).toBeLessThanOrEqual(4);
  });
});

describe('Challenge Modes, Save Migrations & Achievements', () => {
  it('generates deterministic Daily Challenge specs and applies Ironman Embargo rules', () => {
    const d1 = getDailyChallengeSpec(new Date('2026-12-24T10:00:00Z'));
    const d2 = getDailyChallengeSpec(new Date('2026-12-24T22:00:00Z'));
    expect(d1.seedCode).toBe('DAILY-2026-12-24');
    expect(d1.numericSeed).toBe(d2.numericSeed);
    expect(d1.regionId).toBe(d2.regionId);

    const ironman = createInitialState({
      regionId: 'atlantic-corridor',
      challengeMode: 'ironman_embargo',
      seed: 99,
    });
    const normal = createInitialState({
      regionId: 'atlantic-corridor',
      challengeMode: 'standard_campaign',
      seed: 99,
    });
    expect(ironman.tension).toBe(65);
    expect(ironman.resources.revenueM).toBeLessThan(normal.resources.revenueM);
    expect(ironman.yieldBreakdown.effectiveDefectDensity).toBeGreaterThan(
      normal.yieldBreakdown.effectiveDefectDensity,
    );
  });

  it('serializes, deserializes, and migrates v1 saves cleanly while keeping Fabipedia unlocks', () => {
    const state = createInitialState({ regionId: 'pacific-island', seedCode: 'WFR-TEST-01' });
    const prof = {
      ...createDefaultProfile(),
      discoveredFabipedia: ['bldg_trade_embassy'],
    };
    const json = serializeSave(state, prof);
    const loaded = deserializeSave(json);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.migrated).toBe(false);
      expect(loaded.envelope.state.seedCode).toBe('WFR-TEST-01');
      expect(loaded.envelope.state.unlockedFabipedia).toContain('bldg_trade_embassy');
    }

    // Legacy v1 save (missing challengeMode, lowestCashM, unlockedAchievements)
    const legacyV1 = JSON.stringify({
      schemaVersion: 1,
      state: {
        regionId: 'northern-hydro',
        quarter: 7,
        cashM: 310,
        grid: state.grid,
        unlockedFabipedia: ['tech_upw_water'],
      },
    });
    const migrated = deserializeSave(legacyV1);
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      expect(migrated.migrated).toBe(true);
      expect(migrated.envelope.state.challengeMode).toBe('standard_campaign');
      expect(migrated.envelope.state.quarter).toBe(7);
      expect(migrated.envelope.state.unlockedFabipedia).toContain('tech_upw_water');
    }

    // Rejects invalid JSON cleanly
    expect(deserializeSave('{broken').ok).toBe(false);
  });

  it('supports all 14 achievements without throwing', () => {
    expect(ACHIEVEMENTS.length).toBe(14);
    const s = createInitialState({
      regionId: 'pacific-island',
      challengeMode: 'ironman_embargo',
      seed: 55,
    });
    const maxed = {
      ...s,
      quarter: 20,
      status: 'won' as const,
      activeNode: '1.4nm' as const,
      unlockedNodes: ['28nm', '14nm', '7nm', '5nm', '3nm', '2nm', '1.4nm'] as typeof s.unlockedNodes,
      unlockedTechs: ['ultrapure_reclaim', 'grid_microturbine'],
      marketShare: 50,
      tension: 15,
      lowestCashM: 100,
      eventHistory: ['seismic_tremor'],
      unlockedFabipedia: FABIPEDIA_ENTRIES.map((e) => e.id),
      yieldBreakdown: { ...s.yieldBreakdown, yieldPct: 92 },
    };
    const ev = evaluateCampus(maxed);
    const earned = evaluateAchievements({ ...maxed, resources: ev.resources }, []);
    expect(earned).toContain('first_clean_batch');
    expect(earned).toContain('yield_perfectionist');
    expect(earned).toContain('sub_2nm_pioneer');
    expect(earned).toContain('angstrom_visionary');
    expect(earned).toContain('scholar_fabipedia');
    expect(earned).toContain('quake_survivor');
    expect(earned).toContain('zero_borrowing_run');
    expect(earned).toContain('diplomatic_shield');
    expect(earned).toContain('market_hegemon');
    expect(earned).toContain('speed_silicon');
    expect(earned).toContain('ironman_victor');
    expect(earned).toContain('green_megafab');
  });
});
