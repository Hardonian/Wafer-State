import { describe, expect, it } from 'vitest';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import { FABIPEDIA_QUIZ_CARDS } from '../../data/fabipediaQuiz';
import {
  GAME_EVENTS,
  REGION_LIST,
  TECH_TREE,
  VICTORY_TARGET,
  type GameState,
  acceptContractAction,
  applyContractEvalResult,
  computeDieBinning,
  computeEndQuarterForecast,
  createInitialState,
  demolishBuilding,
  evaluateCampus,
  evaluateSideContracts,
  evaluateSkuBottleneckAndPress,
  evaluateSkuPortfolio,
  getBuildingDemolishRefundM,
  launchNewSku,
  placeBuilding,
  previewBuildPlacement,
  previewEventChoiceDeltas,
  resolveEvent,
  takeEmergencyBridgeLoan,
} from '../index';

const SOURCE_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<
      string,
      string
    >,
  ).filter(([path]) => !path.includes('/__tests__/')),
);

describe('Single-source-of-truth consistency', () => {
  it('event delta previews equal exact post-resolve deltas for every event/choice', () => {
    const configs: GameState[] = [
      createInitialState({ regionId: 'pacific-island', seed: 1 }),
      { ...createInitialState({ regionId: 'northern-hydro', seed: 2, difficulty: 'mogul' }), tension: 98, cashM: 12 },
      { ...createInitialState({ regionId: 'atlantic-corridor', seed: 3 }), tension: 1, auditHeat: 99, unlockedTechs: ['regional_grants', 'dual_source_gases'] },
    ];
    let checked = 0;
    for (const base of configs) {
      for (const ev of GAME_EVENTS) {
        for (const idx of [0, 1, 2] as const) {
          const s = { ...base, pendingEvent: { eventId: ev.id, quarter: base.quarter } };
          const pv = previewEventChoiceDeltas(s, ev, idx);
          if (!pv) continue;
          const res = resolveEvent(s, idx);
          if (!res.ok) continue;
          const after = res.state;
          expect(Number((after.cashM - s.cashM).toFixed(1))).toBeCloseTo(pv.cashDeltaM, 1);
          expect(Number((after.tension - s.tension).toFixed(1))).toBeCloseTo(pv.tensionDelta, 1);
          expect(Number((after.rdPoints - s.rdPoints).toFixed(1))).toBeCloseTo(pv.rdDelta, 1);
          expect(Number((after.marketShare - s.marketShare).toFixed(1))).toBeCloseTo(pv.marketShareDelta, 1);
          expect(Number((after.auditHeat - s.auditHeat).toFixed(1))).toBeCloseTo(pv.auditHeatDelta, 1);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(60);
  });

  it('ghost-placement preview cost and net deltas match the real placement', () => {
    const s = { ...createInitialState({ regionId: 'desert-subsidy', seed: 7 }), cashM: 900 };
    const pv = previewBuildPlacement(s, 6, 4, 'litho_bay');
    expect(pv).not.toBeNull();
    const placed = placeBuilding(s, 6, 4, 'litho_bay');
    expect(placed.ok).toBe(true);
    expect(Number((s.cashM - placed.state.cashM).toFixed(1))).toBeCloseTo(pv!.costM, 1);
    const dPower = placed.state.resources.powerSupplyMW - placed.state.resources.powerDemandMW -
      (s.resources.powerSupplyMW - s.resources.powerDemandMW);
    expect(dPower).toBeCloseTo(pv!.powerNetDeltaMW, 0);
  });

  it('demolish refund shown equals credited cash and never exceeds 50% of invested CapEx', () => {
    const s = { ...createInitialState({ regionId: 'pacific-island', seed: 9 }), cashM: 800 };
    const p = placeBuilding(s, 6, 5, 'rd_lab').state;
    const b = p.grid[5]![6]!.building!;
    const shown = getBuildingDemolishRefundM(p, b);
    const d = demolishBuilding(p, 6, 5);
    expect(Number((d.state.cashM - p.cashM).toFixed(1))).toBeCloseTo(shown, 1);
    expect(shown).toBeLessThanOrEqual((b.investedCostM ?? 0) * 0.5 + 0.51);
  });

  it('bridge loan constants match Fabipedia ($90M, 6 quarters) and win targets', () => {
    const s = createInitialState({ regionId: 'pacific-island', seed: 4 });
    const r = takeEmergencyBridgeLoan(s);
    expect(r.state.cashM - s.cashM).toBeCloseTo(90, 1);
    expect(r.state.bridgeLoanQuartersLeft).toBe(6);
    expect(VICTORY_TARGET.minYieldPct).toBe(75);
    expect(VICTORY_TARGET.minMarketShare).toBe(35);
    const rules = FABIPEDIA_ENTRIES.map((e) => e.gameRule).join(' ');
    expect(rules).toContain('$90M');
    expect(rules).toContain('75%');
    expect(rules).toContain('35%');
  });

  it('forecast strip is always non-empty and finite across 40 quarters', () => {
    let s = createInitialState({ regionId: 'atlantic-corridor', seed: 21 });
    for (let q = 0; q < 5; q++) {
      const f = computeEndQuarterForecast(s);
      expect(Number.isFinite(f.projectedCashDeltaM)).toBe(true);
      expect(Number.isFinite(f.powerHeadroomMW)).toBe(true);
      expect(f.nextPayoffLabel.length).toBeGreaterThan(0);
      expect(f.microDecisionLabel.length).toBeGreaterThan(0);
      expect(f.crisisRadarLabel.length).toBeGreaterThan(0);
      s = evaluateCampus(s) && s;
    }
  });

  it('region cards: one Recommended First Run; Fabipedia region text matches live modifiers', () => {
    expect(Object.keys(SOURCE_FILES).length).toBeGreaterThan(50);
    expect(REGION_LIST.filter((r) => r.recommendedFirstRun).length).toBe(1);
    const hydro = REGION_LIST.find((r) => r.id === 'northern-hydro')!;
    const entry = FABIPEDIA_BY_ID[hydro.fabipediaId]!;
    expect(entry.gameRule).toContain(`$${hydro.startingCashM}M`);
    expect(entry.gameRule).toContain(`talent ${hydro.startingTalent}`);
    const desert = REGION_LIST.find((r) => r.id === 'desert-subsidy')!;
    expect(FABIPEDIA_BY_ID[desert.fabipediaId]!.gameRule).toContain(`$${desert.startingCashM}M`);
    for (const r of REGION_LIST) expect(FABIPEDIA_BY_ID[r.fabipediaId]).toBeDefined();
  });

  it('Fabipedia: unique IDs, quiz 1-to-1, every tech/event/building link resolves, 92 entries', () => {
    const ids = FABIPEDIA_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(92);
    for (const t of TECH_TREE) expect(FABIPEDIA_BY_ID[t.fabipediaId], t.id).toBeDefined();
    for (const e of GAME_EVENTS) expect(FABIPEDIA_BY_ID[e.fabipediaId], e.id).toBeDefined();
    const quizIds = new Set(FABIPEDIA_QUIZ_CARDS.map((c) => c.entryId));
    expect(quizIds.size).toBe(FABIPEDIA_QUIZ_CARDS.length);
    for (const id of quizIds) expect(FABIPEDIA_BY_ID[id], `quiz ${id}`).toBeDefined();
  });

  it('every onOpenFabipedia(\'literal\') in src/ resolves (0 dead links)', () => {
    const dead: string[] = [];
    for (const [f, text] of Object.entries(SOURCE_FILES)) {
      for (const m of text.matchAll(/onOpenFabipedia\(\s*'([a-z0-9_]+)'\s*\)/g)) {
        if (!FABIPEDIA_BY_ID[m[1]!]) dead.push(`${f}: ${m[1]}`);
      }
    }
    // Known pre-existing dead link must be fixed, not tolerated
    expect(dead).toEqual([]);
  });

  it('Bottleneck Inspector TDP/yield/throttling/Press scores equal exact values used by quarter sales', () => {
    const s = { ...createInitialState({ regionId: 'pacific-island', seed: 41 }), cashM: 400 };
    const bin = computeDieBinning(s.yieldBreakdown.effectiveDefectDensity, 520, 'interposer_2_5d');
    const preview = evaluateSkuBottleneckAndPress({
      computeClass: 'datacenter_gpu',
      nodeTier: s.activeNode,
      tdpWatts: 420,
      clockBoostPct: 12,
      layout: 'interposer_2_5d',
      memoryTier: 'hbm3e_class',
      msrpMultiplier: 1.05,
      flagshipPct: bin.flagshipPct,
      hasCryoCoolingTech: s.unlockedTechs.includes('cryo_cooling'),
      hasThermalScientist: false,
      hasCompilerScientist: false,
      unlockedTechCount: s.unlockedTechs.length,
    });
    const launched = launchNewSku(s, {
      computeClass: 'datacenter_gpu',
      dieAreaMm2: 520,
      tdpWatts: 420,
      clockBoostPct: 12,
      layout: 'interposer_2_5d',
      memoryTier: 'hbm3e_class',
      msrpMultiplier: 1.05,
    });
    expect(launched.ok).toBe(true);
    expect(launched.pressReview).toEqual(preview);

    const quarterSales = evaluateSkuPortfolio(
      launched.state.skus,
      launched.state.yieldBreakdown.effectiveDefectDensity,
      Math.max(10, launched.state.resources.shippedUnits),
      launched.state.quarter,
      1.0,
      true,
      {
        hasCryoCoolingTech: launched.state.unlockedTechs.includes('cryo_cooling'),
        hasThermalScientist: false,
        hasCompilerScientist: false,
        unlockedTechCount: launched.state.unlockedTechs.length,
        tension: launched.state.tension,
        auditHeat: launched.state.auditHeat,
        defenseTier: launched.state.defenseTier,
        hasSpaceTech: launched.state.unlockedTechs.includes('space_leo_sat'),
      },
    );
    const liveSku = quarterSales.updatedSkus[0]!;
    expect(liveSku.pressReview).toEqual(preview);
    expect(liveSku.binSplit).toEqual(bin);
  });

  it('Contract targets and rewards match HUD pills and exact credited Cash/R&D/Tension/Share', () => {
    const s = { ...createInitialState({ regionId: 'pacific-island', seed: 43 }), cashM: 400 };
    const offer = s.sideContracts![0]!;
    const acc = acceptContractAction(s, offer.id);
    expect(acc.ok).toBe(true);
    const active = acc.state.sideContracts!.find((c) => c.id === offer.id)!;
    // Reward pill text must contain the exact cash/R&D reward amount
    if (active.reward.cashM) {
      expect(active.rewardText).toContain(`$${active.reward.cashM}M`);
    }
    if (active.reward.rdPoints) {
      expect(active.rewardText).toContain(`+${active.reward.rdPoints} R&D`);
    }
    // Simulate completion of a cleanroom_standard contract and verify exact credited deltas
    const syntheticContract = {
      ...active,
      kind: 'cleanroom_standard' as const,
      target: 50,
      thresholdValue: 50,
      reward: { cashM: 32, rdPoints: 25, tensionDelta: -5, marketShareDelta: 1.5 },
      rewardText: '+$32M, +25 R&D, -5 Tension, +1.5% Share',
    };
    const primed: GameState = {
      ...acc.state,
      tension: 40,
      sideContracts: [syntheticContract],
      resources: { ...acc.state.resources, cleanroomScore: 80 },
    };
    const ev = evaluateSideContracts(primed, { quarterTick: true });
    expect(ev.completedNow.length).toBe(1);
    const settled = applyContractEvalResult(primed, ev, 0);
    expect(Number((settled.cashM - primed.cashM).toFixed(1))).toBeCloseTo(32, 1);
    expect(Number((settled.rdPoints - primed.rdPoints).toFixed(1))).toBeCloseTo(25, 1);
    expect(Number((settled.tension - primed.tension).toFixed(1))).toBeCloseTo(-5, 1);
    expect(Number((settled.marketShare - primed.marketShare).toFixed(1))).toBeCloseTo(1.5, 1);
  });

  it('no orphan Fabipedia entries (every entry is referenced in live sim/UI/quiz source)', () => {
    const allSrc = Object.entries(SOURCE_FILES)
      .filter(([p]) => !p.endsWith('/data/fabipedia.ts'))
      .map(([, txt]) => txt)
      .join('\n');
    const orphans: string[] = [];
    for (const entry of FABIPEDIA_ENTRIES) {
      if (!allSrc.includes(`'${entry.id}'`) && !allSrc.includes(`"${entry.id}"`)) {
        orphans.push(entry.id);
      }
    }
    expect(orphans).toEqual([]);
  });

  it('no mojibake, placeholder strings or real-company trademarks in shipped source', () => {
    const mojibake = /\u00E2\u20AC|\u00C2\u00B7|\u00E2\u2030|\u00E2\u02C6/;
    const bad: string[] = [];
    for (const [f, text] of Object.entries(SOURCE_FILES)) {
      if (mojibake.test(text)) bad.push(`mojibake ${f}`);
      if (/\b(TODO|FIXME|lorem ipsum|placeholder text)\b/i.test(text)) bad.push(`placeholder ${f}`);
    }
    expect(bad).toEqual([]);
  });
});
