import { describe, expect, it } from 'vitest';
import exampleScenarioObj from '../../../docs/examples/example_scenario.json';
import { soundEngine, triggerHaptic } from '../../audio/soundEngine';
import { ALL_SCENARIOS, CAMPAIGN_ACTS, CHALLENGE_SCENARIOS } from '../../data/campaigns';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import { auditLocaleCompleteness, t } from '../../i18n';
import {
  BUILTIN_EXAMPLE_MOD_PACK,
  MACRO_PHASES,
  advanceQuarter,
  buildChronicleReport,
  computeStateHash,
  createInitialState,
  deserializeSave,
  evaluateScenarioProgress,
  exportChronicleReplayJson,
  launchNewSku,
  researchTech,
  stepMacroEconomyQuarter,
  validateModPackJson,
} from '../index';

describe('Milestone 5: Autonomous Rival AI, Macro Economy, 3-Act Campaign, Chronicle & Safe Mods', () => {
  it('runs deterministic Rival AI and Macro Economy bull/bust transitions with zero NaN', () => {
    const run8 = () => {
      let s = createInitialState({ regionId: 'pacific-island', seedCode: 'M5-DET-2026' });
      const phasesSeen = new Set<string>([s.macro.phase]);
      for (let i = 0; i < 12; i++) {
        if (s.pendingEvent) s = { ...s, pendingEvent: null };
        s = advanceQuarter(s);
        phasesSeen.add(s.macro.phase);
        expect(Number.isFinite(s.macro.interestRatePct)).toBe(true);
        expect(s.worldWire.length).toBeLessThanOrEqual(3);
      }
      return { hash: computeStateHash(s), phases: phasesSeen.size, chronicleLen: s.chronicle.length };
    };

    const a = run8();
    const b = run8();
    expect(a.hash).toBe(b.hash);
    expect(a.phases).toBeGreaterThanOrEqual(2);
    expect(a.chronicleLen).toBe(13);

    // Explicitly step macro engine 30 quarters to verify full cycle transitions & forecast bounds
    let macro = createInitialState({ regionId: 'desert-subsidy', seed: 123 }).macro;
    let rng = 123;
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const step = stepMacroEconomyQuarter(macro, rng, 6, 0.8);
      macro = step.nextMacro;
      rng = step.nextRngState;
      seen.add(macro.phase);
      expect(MACRO_PHASES[macro.phase]).toBeDefined();
      expect(macro.forecastConfidencePct).toBeGreaterThanOrEqual(55);
      expect(macro.forecastConfidencePct).toBeLessThanOrEqual(94);
    }
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });

  it('supports all 5 Campaign Acts and 9 Challenge Scenarios with Bronze/Silver/Gold medal evaluation', () => {
    expect(CAMPAIGN_ACTS.length).toBe(5);
    expect(CHALLENGE_SCENARIOS.length).toBe(9);
    for (const sc of ALL_SCENARIOS) {
      expect(FABIPEDIA_BY_ID[sc.fabipediaId]).toBeDefined();
    }

    // Act I progression & medal check
    let s = createInitialState({
      regionId: 'pacific-island',
      scenarioId: 'act_1_startup',
    });
    expect(s.quartersLimit).toBe(14);
    s = { ...s, cashM: 600, rdPoints: 200 };
    s = researchTech(s, 'node_14nm').state;
    s = researchTech(s, 'node_7nm').state;
    s = launchNewSku(s, { computeClass: 'datacenter_gpu', codename: 'Act1-GPU' }).state;
    s = { ...s, yieldBreakdown: { ...s.yieldBreakdown, yieldPct: 82 } };

    const prog = evaluateScenarioProgress(s);
    expect(prog.completed).toBe(true);
    expect(['bronze', 'silver', 'gold']).toContain(prog.medal);
  });

  it('generates Executive Chronicle post-mortem reports and valid JSON replay exports', () => {
    let s = createInitialState({ regionId: 'atlantic-corridor', seedCode: 'CHRON-77' });
    for (let i = 0; i < 5; i++) {
      if (s.pendingEvent) s = { ...s, pendingEvent: null };
      s = advanceQuarter(s);
    }
    const report = buildChronicleReport(s);
    expect(report.snapshots.length).toBe(6);
    expect(report.rivalStandings.some((r) => r.isPlayer)).toBe(true);
    expect(report.playerValuationM).toBeGreaterThan(50);

    const replayStr = exportChronicleReplayJson(s);
    const parsed = JSON.parse(replayStr) as { format: string; seedCode: string };
    expect(parsed.format).toBe('wafer-state-chronicle-v1');
    expect(parsed.seedCode).toBe('CHRON-77');
  });

  it('validates the built-in example mod pack and strictly rejects unsafe or malformed JSON', () => {
    const rawExample = JSON.stringify(exampleScenarioObj);
    const valid = validateModPackJson(rawExample);
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.pack.id).toBe(BUILTIN_EXAMPLE_MOD_PACK.id);
      const modded = createInitialState({ regionId: 'pacific-island', modPack: valid.pack });
      expect(modded.regionId).toBe('northern-hydro');
      expect(modded.activeNode).toBe('7nm');
      expect(modded.quartersLimit).toBe(24);
    }

    // Reject external URLs
    const urlPack = validateModPackJson(
      JSON.stringify({
        ...BUILTIN_EXAMPLE_MOD_PACK,
        description: 'Loads https://evil.example/script.js',
      }),
    );
    expect(urlPack.ok).toBe(false);

    // Reject script injection / eval
    const xssPack = validateModPackJson(
      JSON.stringify({
        ...BUILTIN_EXAMPLE_MOD_PACK,
        name: '<script>alert(1)</script>',
      }),
    );
    expect(xssPack.ok).toBe(false);

    // Reject out-of-bounds cash & invalid JSON
    const badBounds = validateModPackJson(
      JSON.stringify({
        ...BUILTIN_EXAMPLE_MOD_PACK,
        scenario: { ...BUILTIN_EXAMPLE_MOD_PACK.scenario!, startingCashM: 999999 },
      }),
    );
    expect(badBounds.ok).toBe(false);
    expect(validateModPackJson('{bad json').ok).toBe(false);
  });
});

describe('Milestone 6: i18n Key Completeness, v1->v6 Save Migration, 92 Fabipedia & Headless Audio/Haptics', () => {
  it('verifies 100% i18n key parity across en/es/ja/zh with zero broken keys', () => {
    const audit = auditLocaleCompleteness();
    expect(audit.ok).toBe(true);
    expect(t('en', 'app.title')).toBe('WAFER STATE');
    expect(t('ja', 'hud.yield')).toBeTruthy();
    expect(t('es', 'hud.nextQuarter')).toBeTruthy();
    expect(t('zh', 'hud.fabipedia')).toBeTruthy();
  });

  it('migrates legacy v1 saves cleanly to v6 with Macro, World Wire, Expansion & Chronicle intact', () => {
    const fresh = createInitialState({ regionId: 'pacific-island', seed: 12 });
    const legacyV1 = JSON.stringify({
      schemaVersion: 1,
      state: {
        regionId: 'desert-subsidy',
        quarter: 9,
        cashM: 280,
        grid: fresh.grid,
      },
    });
    const res = deserializeSave(legacyV1);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migrated).toBe(true);
      expect(res.envelope.schemaVersion).toBe(6);
      expect(res.envelope.state.macro.phase).toBe('balanced_growth');
      expect(res.envelope.state.corps.length).toBe(11);
      expect(res.envelope.state.chronicle.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('has 92 valid Fabipedia entries and runs headless audio & haptics with zero errors', () => {
    expect(FABIPEDIA_ENTRIES.length).toBe(92);
    expect(() => {
      soundEngine.setMuted(false);
      soundEngine.setVolumes({ master: 0.7, sfx: 0.8, ambience: 0.3 });
      soundEngine.play('build');
      soundEngine.play('launch');
      soundEngine.setMuted(true);
      triggerHaptic('medium');
      triggerHaptic('warning');
    }).not.toThrow();
  });
});
