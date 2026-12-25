import { describe, expect, it } from 'vitest';
import { createRegionLandmarks3D, samplePerimeterLoop } from '../../render/fabScene3D';
import { disposeObject3D } from '../../render3d/Campus3D';
import {
  ALL_REGION_LIST,
  advanceQuarter,
  buyCorpStake,
  createInitialState,
  evaluateCampus,
  executeBackroomDeal,
  executeCovertOp,
  getAdvisorTip,
  getGuidedOnboardingStep,
  getOwnedCorpBonuses,
  interactWithCharacter,
  launchHostileTakeover,
  launchNewSku,
  recruitScientist,
  scientistPaperPolicy,
  sellCorpStake,
} from '../index';

describe('Milestone 10: Red-Team Exploit Hardening, Physics Guards & 3D Landmark Integrity', () => {
  it('blocks distressed corporate equity buy->sell infinite cash arbitrage', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 101 });
    s = {
      ...s,
      cashM: 500,
      corps: s.corps.map((c) => (c.id === 'kestrel_silicon' ? { ...c, distressed: true } : c)),
    };
    const bought = buyCorpStake(s, 'kestrel_silicon', 15);
    expect(bought.ok).toBe(true);
    const sold = sellCorpStake(bought.state, 'kestrel_silicon', 15);
    expect(sold.ok).toBe(true);
    // Same-turn buy -> sell must strictly lose spread, never print free cash
    expect(sold.state.cashM).toBeLessThan(s.cashM);
  });

  it('blocks backroom deal cash/multiplier spam and enforces cooldowns', () => {
    let s = createInitialState({ regionId: 'atlantic-corridor', seed: 102 });
    s = { ...s, cashM: 400 };
    const d1 = executeBackroomDeal(s, 'offbook_subsidy_swap');
    expect(d1.ok).toBe(true);
    // Cannot chain another offensive deal in the same quarter
    const d2 = executeBackroomDeal(d1.state, 'gray_shell_routing');
    expect(d2.ok).toBe(false);
    // Cannot repeat offbook_subsidy_swap next quarter either (4-qtr cooldown)
    const nextQ = advanceQuarter(d1.state);
    const d3 = executeBackroomDeal(nextQ, 'offbook_subsidy_swap');
    expect(d3.ok).toBe(false);
  });

  it('caps covert ops at 2/quarter and blocks honeytrap R&D/suspicion spam', () => {
    let s = createInitialState({ regionId: 'desert-subsidy', seed: 103 });
    s = { ...s, cashM: 500 };
    const h1 = executeCovertOp(s, 'counter_intel_honeytrap');
    expect(h1.ok).toBe(true);
    // Immediately re-arming fresh honeytrap is blocked
    const h2 = executeCovertOp(h1.state, 'counter_intel_honeytrap');
    expect(h2.ok).toBe(false);

    const op2 = executeCovertOp(h1.state, 'headhunt_architect', 'kestrel_silicon');
    expect(op2.ok).toBe(true);
    // 3rd covert op in same quarter blocked
    const op3 = executeCovertOp(op2.state, 'blueprint_recon', 'kestrel_silicon');
    expect(op3.ok).toBe(false);
  });

  it('blocks scientist infinite publish/classify money & R&D spam and character summit spam', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 104 });
    s = { ...s, cashM: 500 };
    s = recruitScientist(s, 'sci_hana_suzuki').state;
    const p1 = scientistPaperPolicy(s, 'sci_hana_suzuki', 'publish_open');
    expect(p1.ok).toBe(true);
    // Repeat open publish on same quarter blocked!
    expect(scientistPaperPolicy(p1.state, 'sci_hana_suzuki', 'publish_open').ok).toBe(false);

    const c1 = scientistPaperPolicy(p1.state, 'sci_hana_suzuki', 'classify_secret');
    expect(c1.ok).toBe(true);
    // Repeat classify on same quarter blocked!
    expect(scientistPaperPolicy(c1.state, 'sci_hana_suzuki', 'classify_secret').ok).toBe(false);

    // Character summit hosting capped to 1/quarter per character
    const ch1 = interactWithCharacter(s, 'char_claire_duval', 'build_rapport');
    expect(ch1.ok).toBe(true);
    expect(interactWithCharacter(ch1.state, 'char_claire_duval', 'build_rapport').ok).toBe(false);
  });

  it('caps active SKU portfolio at 6 and grants real acquisition bonuses for all Frontier corps + StrataCloud', () => {
    let s = createInitialState({
      regionId: 'alpine-quantum',
      seed: 105,
      enabledExpansions: ['core_v1', 'exp1_frontier_horizons'],
    });
    s = { ...s, cashM: 4000 };
    // Starter already has 1 active SKU; launching 5 more reaches cap of 6
    for (let i = 0; i < 5; i++) {
      const r = launchNewSku(s, { computeClass: 'desktop_server_cpu', codename: `CPU-${i}` });
      expect(r.ok).toBe(true);
      s = r.state;
    }
    // 7th active SKU cleanly rejected
    expect(launchNewSku(s, { computeClass: 'mobile_soc', codename: 'Overflow-SoC' }).ok).toBe(false);

    // Acquire all 4 Frontier corps + StrataCloud and confirm real bonuses apply
    for (const cid of [
      'stratacloud',
      'lumen_photonics',
      'helvetia_cryo',
      'synapse_robotics',
      'selene_foundry',
    ]) {
      const acq = launchHostileTakeover(s, cid);
      expect(acq.ok).toBe(true);
      s = acq.state;
    }
    const bonuses = getOwnedCorpBonuses(s.corps);
    expect(bonuses.revenueMult).toBeGreaterThan(1.2);
    expect(bonuses.packagingMult).toBeGreaterThan(1.1);
    expect(bonuses.waferOutputMult).toBeGreaterThan(1.1);
    expect(bonuses.defectMult).toBeLessThan(0.9);
    expect(bonuses.bonusRdPerQuarter).toBeGreaterThanOrEqual(22);

    // Vertically integrating all 8 materials never produces negative campus upkeep
    const allVert = {
      ...s,
      supplyChain: s.supplyChain.map((m) => ({ ...m, verticalIntegrated: true })),
    };
    expect(evaluateCampus(allVert).resources.upkeepM).toBeGreaterThanOrEqual(2);
  });

  it('prioritizes live Lunar UPW shortage in Advisor on Act V Turn 1 and cleanly disposes all 6 region 3D landmarks', () => {
    const act5 = createInitialState({
      regionId: 'lunar-ridge',
      scenarioId: 'act_5_quantum_lunar',
      enabledExpansions: ['core_v1', 'exp1_frontier_horizons'],
    });
    const tip = getAdvisorTip(act5);
    expect(tip.id).toBe('upw_deficit');
    expect(getGuidedOnboardingStep(act5).done).toBe(true);

    // Every region builds rich SimCity 3D cityscape + transit landmarks and disposes 100% cleanly
    for (const reg of ALL_REGION_LIST) {
      const lm = createRegionLandmarks3D(reg.id);
      const disp = disposeObject3D(lm);
      expect(disp.geometries).toBeGreaterThanOrEqual(40);
      expect(disp.materials).toBeGreaterThanOrEqual(40);
    }

    // Perimeter loop sampling produces finite closed coordinates for highway traffic & Maglev
    for (let i = 0; i <= 10; i++) {
      const pt = samplePerimeterLoop(i / 10, 1.35, 1.0);
      expect(Number.isFinite(pt.pos.x)).toBe(true);
      expect(Number.isFinite(pt.pos.z)).toBe(true);
      expect(Number.isFinite(pt.rotY)).toBe(true);
    }
  });
});
