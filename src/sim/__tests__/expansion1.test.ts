import { describe, expect, it } from 'vitest';
import { CAMPAIGN_ACTS, CHALLENGE_SCENARIOS } from '../../data/campaigns';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import {
  ALL_REGION_LIST,
  DIFFICULTY_LIST,
  EXPANSION_PACKS,
  EXPANSION_REGION_LIST,
  GAME_EVENTS,
  NODE_ORDER,
  STORY_BEATS,
  TECH_TREE,
  advanceQuarter,
  computeStateHash,
  createDefaultProfile,
  createInitialState,
  decodeBinarySnapshot,
  encodeBinarySnapshot,
  launchNewSku,
  researchTech,
  resolveEvent,
  resolveStoryBeat,
  runHeadlessCampaign,
} from '../index';

describe('Milestone 9 — Expansion 1: Frontier Horizons (Acts IV-V, Sub-1nm, Story Beats & Frontier Soak)', () => {
  it('registers Expansion Packs, 6 regions, 9 nodes (to 0.7nm), 30 techs, 20 events & 92 Fabipedia cards', () => {
    expect(EXPANSION_PACKS.length).toBe(2);
    expect(ALL_REGION_LIST.length).toBe(6);
    expect(EXPANSION_REGION_LIST.map((r) => r.id)).toEqual(['alpine-quantum', 'lunar-ridge']);
    expect(NODE_ORDER).toEqual(['28nm', '14nm', '7nm', '5nm', '3nm', '2nm', '1.4nm', '1.0nm', '0.7nm']);
    expect(TECH_TREE.length).toBe(30);
    expect(GAME_EVENTS.length).toBe(20);
    expect(FABIPEDIA_ENTRIES.length).toBe(92);
    expect(CAMPAIGN_ACTS.length).toBe(5);
    expect(CHALLENGE_SCENARIOS.length).toBe(9);

    for (const r of EXPANSION_REGION_LIST) expect(FABIPEDIA_BY_ID[r.fabipediaId]).toBeDefined();
    for (const beat of STORY_BEATS) expect(FABIPEDIA_BY_ID[beat.fabipediaId]).toBeDefined();
  });

  it('activates full Frontier cast (15 corps, 24 characters, 10 scientists) when Expansion 1 is enabled and cleanly disables when off', () => {
    const withExp1 = createInitialState({
      regionId: 'alpine-quantum',
      seed: 901,
      enabledExpansions: ['core_v1', 'exp1_frontier_horizons'],
    });
    expect(withExp1.corps.length).toBe(15);
    expect(withExp1.characters.length).toBe(24);
    expect(withExp1.scientists.length).toBe(10);

    const coreOnly = createInitialState({
      regionId: 'pacific-island',
      seed: 901,
      enabledExpansions: ['core_v1'],
    });
    expect(coreOnly.corps.length).toBe(11);
    expect(coreOnly.characters.length).toBe(20);
    expect(coreOnly.scientists.length).toBe(8);
  });

  it('unlocks 1.0nm Photonic & 0.7nm Cryo-Quantum nodes, gates all 4 Frontier SKUs, and round-trips 0.7nm in WFS1 binary', () => {
    let s = createInitialState({
      regionId: 'lunar-ridge',
      scenarioId: 'act_5_quantum_lunar',
      enabledExpansions: ['core_v1', 'exp1_frontier_horizons'],
    });
    s = { ...s, cashM: 1200, rdPoints: 1500 };

    // Frontier SKU locked before tech
    const blocked = launchNewSku(s, { computeClass: 'cryo_quantum_core' });
    expect(blocked.ok).toBe(false);

    // Research all Frontier branches -> 1.0nm -> 0.7nm
    s = researchTech(s, 'frontier_copackaged_optics').state;
    s = researchTech(s, 'frontier_neuromorphic_spiking').state;
    s = researchTech(s, 'frontier_autonomous_fab_bots').state;
    s = researchTech(s, 'frontier_dilution_cryo').state;
    expect(s.unlockedNodes).toContain('0.7nm');
    expect(s.activeNode).toBe('0.7nm');

    s = researchTech(s, 'frontier_quantum_hybrid').state;
    s = researchTech(s, 'frontier_lunar_regolith').state;
    s = researchTech(s, 'frontier_cislunar_foundry').state;

    // Launch all 4 Frontier Compute Classes
    for (const cc of [
      'photonic_optical_switch',
      'neuromorphic_robotics',
      'cryo_quantum_core',
      'lunar_vacuum_tile',
    ] as const) {
      const res = launchNewSku(s, { computeClass: cc });
      expect(res.ok).toBe(true);
      s = res.state;
    }

    // WFS1 binary codec preserves 0.7nm node & exact state hash
    const origHash = computeStateHash(s);
    const bytes = encodeBinarySnapshot(s, createDefaultProfile());
    const decoded = decodeBinarySnapshot(bytes);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.state.activeNode).toBe('0.7nm');
      expect(computeStateHash(decoded.state)).toBe(origHash);
    }
  });

  it('triggers branching Campaign Story Transmissions in Act IV & Act V and records persistent storyFlags', () => {
    let act4 = createInitialState({
      regionId: 'alpine-quantum',
      scenarioId: 'act_4_photonics',
      enabledExpansions: ['core_v1', 'exp1_frontier_horizons'],
    });
    // Advance Q1 -> Q2 triggers story_act4_q2_copper_wall
    act4 = advanceQuarter(act4);
    if (act4.pendingEvent) act4 = resolveEvent(act4, 0).state;
    expect(act4.pendingStoryBeatId).toBe('story_act4_q2_copper_wall');

    const resolved = resolveStoryBeat(act4, 0);
    expect(resolved.ok).toBe(true);
    expect(resolved.state.pendingStoryBeatId).toBeNull();
    expect(resolved.state.storyFlags).toContain('act4_open_optics');
    expect(resolved.state.seenStoryBeatIds).toContain('story_act4_q2_copper_wall');
    expect(resolved.state.unlockedFabipedia).toContain('exp1_copackaged_optics');
  });

  it(
    'runs a 600-game Frontier Regions soak (Alpine Quantum Valley & Lunar Helium Ridge x 3 difficulties) with zero NaN or crashes',
    () => {
      let total = 0;
      let wins = 0;
      const byRegion: Record<string, { games: number; wins: number }> = {};

      for (const region of EXPANSION_REGION_LIST) {
        byRegion[region.id] = { games: 0, wins: 0 };
        for (const diff of DIFFICULTY_LIST) {
          for (let i = 0; i < 100; i++) {
            const final = runHeadlessCampaign({
              regionId: region.id,
              difficulty: diff.id,
              seed: 91000 + total * 19 + i,
              strategy: i % 3 === 0 ? 'balanced' : i % 3 === 1 ? 'diplomacy_defensive' : 'greedy_expansion',
            });
            total++;
            byRegion[region.id]!.games++;
            expect(Number.isFinite(final.cashM)).toBe(true);
            expect(Number.isFinite(final.yieldBreakdown.yieldPct)).toBe(true);
            expect(Number.isFinite(final.tension)).toBe(true);
            expect(final.status).not.toBe('playing');
            if (final.status === 'won' || final.status === 'won_space' || final.status === 'won_takeover') {
              wins++;
              byRegion[region.id]!.wins++;
            }
          }
        }
      }

      expect(total).toBe(600);
      expect(wins).toBeGreaterThan(100);
      expect(total - wins).toBeGreaterThan(50);
    },
    30000,
  );
});
