import { describe, expect, it } from 'vitest';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import {
  DIFFICULTY_LIST,
  EVENT_BY_ID,
  REGION_LIST,
  SHARED_KERNEL_BUFFER,
  advanceQuarter,
  advanceUntilAlert,
  computeStateHash,
  createDefaultProfile,
  createInitialState,
  decodeBinaryBase64,
  decodeBinarySnapshot,
  encodeBinaryBase64,
  encodeBinarySnapshot,
  evaluateAchievements,
  evaluateCampus,
  evaluateCampusReferenceJS,
  evaluatePackedCampusKernel,
  evaluateSkuBottleneckAndPress,
  getConditionalEventChoice,
  getGuidedOnboardingStep,
  launchNewSku,
  packGridIntoBuffer,
  placeBuilding,
  researchTech,
  resolveEvent,
  runHeadlessCampaign,
  takeEmergencyBridgeLoan,
  upgradeBuilding,
} from '../index';

describe('Milestone 7: Packed Typed-Array Kernel, WFS1 Binary CRC32 Codec & Clean-Room REA Mechanics', () => {
  it('maintains bit-exact deterministic parity between packed typed-array kernel and reference JS evaluator', () => {
    expect(SHARED_KERNEL_BUFFER.byteLength).toBe(1904);

    for (const region of REGION_LIST) {
      let s = createInitialState({ regionId: region.id, seed: 700 + region.id.length });
      s = { ...s, cashM: 800, rdPoints: 400 };
      s = placeBuilding(s, 4, 2, 'cleanroom_hepa').state;
      s = placeBuilding(s, 5, 2, 'cooling_tower').state;
      s = placeBuilding(s, 1, 4, 'upw_plant').state;
      s = placeBuilding(s, 6, 3, 'power_substation').state;
      s = placeBuilding(s, 3, 1, 'litho_bay').state;
      s = upgradeBuilding(s, 2, 2).state;
      s = researchTech(s, 'node_14nm').state;
      s = researchTech(s, 'node_7nm').state;

      const packed = evaluateCampus(s).resources;
      const ref = evaluateCampusReferenceJS(s);

      expect(packed.powerSupplyMW).toBe(ref.powerSupplyMW);
      expect(packed.powerDemandMW).toBe(ref.powerDemandMW);
      expect(packed.upwSupplyML).toBe(ref.upwSupplyML);
      expect(packed.upwDemandML).toBe(ref.upwDemandML);
      expect(packed.coolingCapacity).toBe(ref.coolingCapacity);
      expect(packed.thermalLoad).toBe(ref.thermalLoad);
      expect(packed.waferStarts).toBe(ref.waferStarts);
    }
  });

  it('round-trips WFS1 binary snapshots & Base64 replays and strictly rejects CRC32 tampering', () => {
    let s = createInitialState({ regionId: 'pacific-island', seedCode: 'WFS-BIN-2026' });
    s = placeBuilding(s, 4, 2, 'cleanroom_hepa').state;
    s = advanceQuarter(s);
    if (s.pendingEvent) s = resolveEvent(s, 0).state;
    s = advanceQuarter(s);

    const profile = { ...createDefaultProfile(), discoveredFabipedia: [...s.unlockedFabipedia] };
    const origHash = computeStateHash(s);

    // Binary Uint8Array round-trip
    const rawBytes = encodeBinarySnapshot(s, profile);
    expect(rawBytes[0]).toBe(0x57); // 'W'
    expect(rawBytes[1]).toBe(0x46); // 'F'
    expect(rawBytes[2]).toBe(0x53); // 'S'
    expect(rawBytes[3]).toBe(0x31); // '1'

    const decoded = decodeBinarySnapshot(rawBytes);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.headerQuarter).toBe(s.quarter);
      expect(computeStateHash(decoded.state)).toBe(origHash);
    }

    // Base64 WFS1:... string round-trip
    const b64 = encodeBinaryBase64(s, profile);
    expect(b64.startsWith('WFS1:')).toBe(true);
    const decodedB64 = decodeBinaryBase64(b64);
    expect(decodedB64.ok).toBe(true);
    if (decodedB64.ok) {
      expect(computeStateHash(decodedB64.state)).toBe(origHash);
    }

    // Tamper 1 bit in the middle of the binary payload -> CRC32 must reject
    const tampered = new Uint8Array(rawBytes);
    tampered[Math.floor(tampered.length / 2)]! ^= 0x01;
    const tamperRes = decodeBinarySnapshot(tampered);
    expect(tamperRes.ok).toBe(false);
    if (!tamperRes.ok) {
      expect(tamperRes.error).toMatch(/CRC32/i);
    }

    // Bad magic header -> rejected
    const badMagic = new Uint8Array(rawBytes);
    badMagic[0] = 0x00;
    expect(decodeBinarySnapshot(badMagic).ok).toBe(false);
  });

  it('implements Silicon Empire Bottleneck Inspector, Driver Readiness, and $18M early SKU tape-out', () => {
    const throttled = evaluateSkuBottleneckAndPress({
      computeClass: 'mobile_soc',
      nodeTier: '28nm',
      tdpWatts: 25,
      clockBoostPct: 30,
      layout: 'monolithic',
      memoryTier: 'gddr_class',
      msrpMultiplier: 1.0,
      flagshipPct: 68,
      hasCryoCoolingTech: false,
      hasThermalScientist: false,
      hasCompilerScientist: false,
      unlockedTechCount: 0,
    });
    expect(throttled.thermalThrottlePct).toBeGreaterThan(10);
    expect(throttled.bottleneckVerdict).toMatch(/throttled/i);

    const polished = evaluateSkuBottleneckAndPress({
      computeClass: 'mobile_soc',
      nodeTier: '7nm',
      tdpWatts: 8,
      clockBoostPct: 0,
      layout: 'chiplet_3d',
      memoryTier: 'gddr_class',
      msrpMultiplier: 1.0,
      flagshipPct: 78,
      hasCryoCoolingTech: true,
      hasThermalScientist: true,
      hasCompilerScientist: true,
      unlockedTechCount: 8,
    });
    expect(polished.thermalThrottlePct).toBe(0);
    expect(polished.driverReadinessPct).toBeGreaterThan(throttled.driverReadinessPct);
    expect(polished.overallScore).toBeGreaterThan(throttled.overallScore);

    // Early-game $18M tape-out works cleanly on Q1
    const s0 = createInitialState({ regionId: 'desert-subsidy', seed: 42 });
    const launched = launchNewSku(s0, {
      computeClass: 'desktop_server_cpu',
      codename: 'Kestrel-1',
      clockBoostPct: 5,
    });
    expect(launched.ok).toBe(true);
    expect(launched.state.cashM).toBeCloseTo(s0.cashM - 18, 1);
    expect(launched.state.skus[0]?.pressReview).toBeDefined();
    expect(launched.state.unlockedFabipedia).toContain('m7_thermal_throttling');
    expect(launched.state.unlockedFabipedia).toContain('m7_driver_ecosystem');
  });

  it('unlocks 3rd Conditional Leverage Choices, Guided Q1-Q3 Objectives, Bridge Loans, and Smart Auto-Step', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 515 });
    const q1Guide = getGuidedOnboardingStep(s);
    expect(q1Guide).not.toBeNull();
    expect(q1Guide?.stepNumber).toBe(1);

    // 3rd conditional choice on supply event when Dual-Source tech is unlocked
    const withDual = {
      ...s,
      unlockedTechs: [...s.unlockedTechs, 'dual_source_gases'],
      pendingEvent: { eventId: 'rare_earth_embargo', quarter: 5 },
    };
    const ev = EVENT_BY_ID['rare_earth_embargo']!;
    const cond = getConditionalEventChoice(ev, withDual);
    expect(cond).not.toBeNull();
    expect(cond?.conditionBadge).toMatch(/DUAL-SOURCE/i);

    const resolved = resolveEvent(withDual, 2);
    expect(resolved.ok).toBe(true);
    expect(resolved.state.pendingEvent).toBeNull();
    expect(resolved.state.rdPoints).toBeGreaterThan(withDual.rdPoints);

    // Emergency Bridge Loan gives +$90M once, adds repayment, and disqualifies zero_borrowing_run
    const loaned = takeEmergencyBridgeLoan(s);
    expect(loaned.ok).toBe(true);
    expect(loaned.state.cashM).toBeCloseTo(s.cashM + 90, 1);
    expect(loaned.state.bridgeLoanTaken).toBe(true);
    expect(loaned.state.bridgeLoanQuartersLeft).toBe(6);
    expect(takeEmergencyBridgeLoan(loaned.state).ok).toBe(false);

    const wonWithLoan = { ...loaned.state, status: 'won' as const, lowestCashM: 120 };
    expect(evaluateAchievements(wonWithLoan, [])).not.toContain('zero_borrowing_run');

    // Smart Auto-Step halts gracefully on alert / event / radar
    const auto = advanceUntilAlert(s, 8);
    expect(auto.quartersAdvanced).toBeGreaterThanOrEqual(1);
    expect(auto.quartersAdvanced).toBeLessThanOrEqual(8);
    expect(auto.stopReason.length).toBeGreaterThan(0);

    // All 4 new Milestone 7 Fabipedia entries exist and total is 92 (with Expansion 1)
    expect(FABIPEDIA_ENTRIES.length).toBe(92);
    expect(FABIPEDIA_BY_ID['m7_thermal_throttling']).toBeDefined();
    expect(FABIPEDIA_BY_ID['m7_driver_ecosystem']).toBeDefined();
    expect(FABIPEDIA_BY_ID['m7_brinkmanship_thresholds']).toBeDefined();
    expect(FABIPEDIA_BY_ID['m7_deterministic_kernel']).toBeDefined();
  });

  it(
    'benchmarks packed typed-array kernel speedup vs reference JS and runs 5,000-game 40-quarter seeded soak with zero NaN',
    () => {
      // 1. Hot-path kernel micro-benchmark: 60,000 campus evaluations (Packed Typed-Array vs Reference JS)
      let benchState = createInitialState({ regionId: 'pacific-island', seed: 9001 });
      benchState = { ...benchState, cashM: 900 };
      benchState = placeBuilding(benchState, 4, 2, 'cleanroom_hepa').state;
      benchState = placeBuilding(benchState, 5, 2, 'cooling_tower').state;
      benchState = placeBuilding(benchState, 1, 4, 'upw_plant').state;
      benchState = placeBuilding(benchState, 6, 3, 'power_substation').state;
      benchState = placeBuilding(benchState, 3, 1, 'litho_bay').state;
      packGridIntoBuffer(benchState.grid, SHARED_KERNEL_BUFFER);

      const kernelMults = {
        nodeOrder: 0,
        basePowerSupplyMW: 26,
        baseUpwSupplyML: 9,
        baseCoolingCap: 14,
        baseCleanroomScore: 18,
        basePackagingCap: 6,
        baseTalentSkill: 65,
        baseRdPerQuarter: 3,
        baseUpkeepM: 0,
        powerSupplyMult: 1,
        upwSupplyMult: 1,
        coolingSupplyMult: 1,
        packagingSupplyMult: 1,
        waferOutputMult: 1,
        upkeepMult: 1,
      };

      // Warmup JIT
      for (let i = 0; i < 2000; i++) {
        evaluateCampusReferenceJS(benchState);
        evaluatePackedCampusKernel(SHARED_KERNEL_BUFFER, kernelMults);
      }

      const ITERS = 60_000;
      const tRef0 = performance.now();
      let refSink = 0;
      for (let i = 0; i < ITERS; i++) {
        refSink += evaluateCampusReferenceJS(benchState).waferStarts;
      }
      const refMs = performance.now() - tRef0;

      const tPacked0 = performance.now();
      let packedSink = 0;
      for (let i = 0; i < ITERS; i++) {
        packGridIntoBuffer(benchState.grid, SHARED_KERNEL_BUFFER);
        packedSink +=
          Math.round(evaluatePackedCampusKernel(SHARED_KERNEL_BUFFER, kernelMults).waferStarts * 10) / 10;
      }
      const packedMs = performance.now() - tPacked0;

      expect(refSink).toBeGreaterThan(0);
      expect(Math.abs(packedSink - refSink)).toBeLessThan(0.01);
      const speedup = refMs / Math.max(0.001, packedMs);

      // 2. 5,000-game 40-quarter seeded soak across all 4 regions x 3 difficulties
      const totalTarget = 5004; // 4 regions * 3 difficulties * 417 seeds
      const seedsPerCell = 417;
      let games = 0;
      let wins = 0;
      let losses = 0;
      const tSoak0 = performance.now();

      for (const region of REGION_LIST) {
        for (const diff of DIFFICULTY_LIST) {
          for (let i = 0; i < seedsPerCell; i++) {
            const final = runHeadlessCampaign({
              regionId: region.id,
              difficulty: diff.id,
              seed: 70000 + games * 17 + i,
              strategy: i % 3 === 0 ? 'balanced' : i % 3 === 1 ? 'diplomacy_defensive' : 'greedy_expansion',
            });
            games++;
            expect(Number.isFinite(final.cashM)).toBe(true);
            expect(Number.isFinite(final.yieldBreakdown.yieldPct)).toBe(true);
            expect(Number.isFinite(final.tension)).toBe(true);
            expect(Number.isFinite(final.marketShare)).toBe(true);
            expect(final.status).not.toBe('playing');
            if (final.status === 'won' || final.status === 'won_space' || final.status === 'won_takeover') {
              wins++;
            } else {
              losses++;
            }
          }
        }
      }
      const soakMs = performance.now() - tSoak0;

      console.info(
        JSON.stringify(
          {
            benchmark: {
              iterations: ITERS,
              referenceJsTotalMs: Number(refMs.toFixed(2)),
              packedKernelTotalMs: Number(packedMs.toFixed(2)),
              speedupFactor: Number(speedup.toFixed(2)),
              bufferBytes: SHARED_KERNEL_BUFFER.byteLength,
            },
            soak5000: {
              games,
              wins,
              losses,
              winRatePct: Number(((wins / games) * 100).toFixed(1)),
              totalMs: Number(soakMs.toFixed(1)),
              msPer40QuarterRun: Number((soakMs / games).toFixed(3)),
            },
          },
          null,
          2,
        ),
      );

      expect(games).toBe(totalTarget);
      expect(wins).toBeGreaterThan(250);
      expect(losses).toBeGreaterThan(250);
      // Packed typed-array kernel should outperform object/array-allocating reference JS
      expect(packedMs).toBeLessThan(refMs);
    },
    90000,
  );
});
