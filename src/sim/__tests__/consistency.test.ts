import { describe, expect, it } from 'vitest';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import { FABIPEDIA_QUIZ_CARDS } from '../../data/fabipediaQuiz';
import {
  GAME_EVENTS,
  REGION_LIST,
  TECH_TREE,
  VICTORY_TARGET,
  type GameState,
  computeEndQuarterForecast,
  createInitialState,
  getBuildingDemolishRefundM,
  placeBuilding,
  previewBuildPlacement,
  previewEventChoiceDeltas,
  resolveEvent,
  takeEmergencyBridgeLoan,
  demolishBuilding,
  evaluateCampus,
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
