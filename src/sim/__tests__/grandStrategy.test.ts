import { describe, expect, it } from 'vitest';
import { FABIPEDIA_BY_ID, FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import {
  BACKROOM_DEAL_LIST,
  COMPUTE_CLASS_LIST,
  COVERT_OP_LIST,
  DEFENSE_TIERS,
  TECH_TREE,
  acceptCorpDeal,
  advanceQuarter,
  assignScientist,
  buyCorpStake,
  computeDieBinning,
  createInitialState,
  defendHostileBid,
  executeBackroomDeal,
  executeCovertOp,
  interactWithCharacter,
  launchHostileTakeover,
  launchNewSku,
  launchOrbitalPayload,
  manageSupplyMaterial,
  recruitScientist,
  researchTech,
  scientistPaperPolicy,
  sellCorpStake,
  setTransitLane,
  upgradeDefenseTier,
  upgradeEsdPackaging,
} from '../index';

describe('Milestone 3: Living Mega-Corps, Espionage, M&A, Defense & Space', () => {
  it('runs AI corp turn loops, generates dynamic deals, and executes stakes/takeovers cleanly', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 303 });
    expect(s.corps.length).toBe(10);

    // Advance 2 quarters to trigger corp simulation & quarterly deals
    s = advanceQuarter(s);
    if (s.pendingEvent) s = { ...s, pendingEvent: null };
    s = advanceQuarter(s);

    expect(s.corpDeals.length).toBeGreaterThan(0);
    const deal = s.corpDeals[0]!;
    const dealRes = acceptCorpDeal({ ...s, cashM: 500 }, deal.id);
    expect(dealRes.ok).toBe(true);
    expect(dealRes.state.corpDeals.some((d) => d.id === deal.id)).toBe(false);

    // Buy 30% stake in Vanguard Litho to activate Supplier Priority Lock
    let m = { ...s, cashM: 2500 };
    m = buyCorpStake(m, 'vanguard_litho', 15).state;
    m = buyCorpStake(m, 'vanguard_litho', 15).state;
    const vanguard = m.corps.find((c) => c.id === 'vanguard_litho')!;
    expect(vanguard.playerStakePct).toBe(30);
    expect(vanguard.supplierPriorityLock).toBe(true);

    // Sell 15% stake recovers cash
    const beforeSell = m.cashM;
    m = sellCorpStake(m, 'vanguard_litho', 15).state;
    expect(m.cashM).toBeGreaterThan(beforeSell);

    // Hostile takeover of 3 corps (including 1 foundry) at >=30% market share triggers Takeover Victory!
    m = { ...m, cashM: 5000, marketShare: 36 };
    m = launchHostileTakeover(m, 'kestrel_silicon').state;
    m = launchHostileTakeover(m, 'nordic_minerals').state;
    m = launchHostileTakeover(m, 'aegis_orbital').state;
    const postTakeover = advanceQuarter(m);
    expect(postTakeover.status).toBe('won_takeover');
  });

  it('handles espionage suspicion, honeytrap defense, detection blowback, and Poison Pill / Sovereign Veto', () => {
    let s = createInitialState({ regionId: 'atlantic-corridor', seed: 404 });
    s = { ...s, cashM: 500 };

    // Honeytrap never gets caught and lowers suspicion
    const ht = executeCovertOp({ ...s, suspicion: 30 }, 'counter_intel_honeytrap');
    expect(ht.ok).toBe(true);
    expect(ht.caught).toBe(false);
    expect(ht.state.suspicion).toBeLessThan(30);
    expect(ht.state.honeytrapQuarters).toBe(4);

    // Repeated covert ops raise suspicion deterministically
    const op = executeCovertOp(s, 'leak_defect_report', 'kestrel_silicon');
    expect(op.ok).toBe(true);
    expect(op.state.suspicion).toBeGreaterThan(0);

    // Defend incoming hostile bid with Poison Pill & Sovereign Veto
    const underBid = {
      ...s,
      incomingTakeoverBid: {
        corpId: 'byteforge_fab',
        corpName: 'ByteForge Fab',
        offerPremiumPct: 24,
        threatLevel: 'high' as const,
        quarter: 10,
      },
    };
    const pill = defendHostileBid(underBid, 'poison_pill');
    expect(pill.ok).toBe(true);
    expect(pill.state.incomingTakeoverBid).toBeNull();
    expect(pill.state.cashM).toBeLessThan(underBid.cashM);

    const veto = defendHostileBid(underBid, 'sovereign_veto');
    expect(veto.ok).toBe(true);
    expect(veto.state.incomingTakeoverBid).toBeNull();
    expect(veto.state.tension).toBeGreaterThan(underBid.tension);
  });

  it('implements Trusted Foundry Defense trade-offs and Space & Orbital Hegemony Victory', () => {
    let s = createInitialState({ regionId: 'desert-subsidy', seed: 505 });
    s = { ...s, quarter: 14, cashM: 1200, rdPoints: 600 };

    // Upgrade Defense Tier 0 -> 1 -> 2
    s = upgradeDefenseTier(s).state;
    expect(s.defenseTier).toBe(1);
    s = upgradeDefenseTier(s).state;
    expect(s.defenseTier).toBe(2);
    expect(DEFENSE_TIERS[2].quarterlyContractM).toBeGreaterThan(0);

    // Research entire 4th Space Tech Branch
    s = researchTech(s, 'node_14nm').state;
    s = researchTech(s, 'space_leo_sat').state;
    s = researchTech(s, 'space_rad_hard_comms').state;
    s = researchTech(s, 'space_microgravity_crystals').state;
    s = researchTech(s, 'space_orbital_datacenter').state;
    expect(s.unlockedTechs).toContain('space_orbital_datacenter');

    // Launch 2 Orbital AI Cores to trigger Space Hegemony Victory
    let launches = 0;
    let guard = 0;
    while (s.status === 'playing' && guard < 15) {
      guard++;
      s = { ...s, launchWindowCountdown: 0, cashM: 1000, yieldBreakdown: { ...s.yieldBreakdown, yieldPct: 82 } };
      const res = launchOrbitalPayload(s);
      s = res.state;
      if (res.launched) launches++;
    }
    expect(launches).toBeGreaterThanOrEqual(2);
    expect(s.status).toBe('won_space');
  });
});

describe('Milestone 4: Characters, Scientists, GPU Die-Binning, Supply Chain, Logistics & Backroom', () => {
  it('supports 20 named characters and recruitable scientists with publish/classify policies', () => {
    let s = createInitialState({ regionId: 'pacific-island', seed: 606 });
    expect(s.characters.length).toBe(20);
    expect(s.scientists.length).toBe(8);

    const charRes = interactWithCharacter(s, 'char_claire_duval', 'build_rapport');
    expect(charRes.ok).toBe(true);
    expect(charRes.state.tension).toBeLessThan(s.tension);

    const hire = recruitScientist(charRes.state, 'sci_hana_suzuki');
    expect(hire.ok).toBe(true);
    const assigned = assignScientist(hire.state, 'sci_hana_suzuki', 'sabbatical');
    expect(assigned.ok).toBe(true);

    const pub = scientistPaperPolicy(assigned.state, 'sci_hana_suzuki', 'publish_open');
    expect(pub.ok).toBe(true);
    expect(pub.state.cashM).toBeGreaterThan(assigned.state.cashM);

    const sec = scientistPaperPolicy(pub.state, 'sci_hana_suzuki', 'classify_secret');
    expect(sec.ok).toBe(true);
    expect(sec.state.rdPoints).toBeGreaterThan(pub.state.rdPoints);
  });

  it('computes authentic Murphy-Poisson die binning where 3D chiplets outperform monolithic on large GPUs', () => {
    const mono = computeDieBinning(0.55, 680, 'monolithic');
    const chiplet = computeDieBinning(0.55, 680, 'chiplet_3d');
    expect(chiplet.flagshipPct).toBeGreaterThan(mono.flagshipPct);
    expect(mono.flagshipPct + mono.proPct + mono.mainstreamPct + mono.budgetPct + mono.scrapPct).toBeGreaterThanOrEqual(99);

    let s = createInitialState({ regionId: 'northern-hydro', seed: 707 });
    const skuRes = launchNewSku(s, {
      computeClass: 'datacenter_gpu',
      codename: 'Helios-GX 100',
      layout: 'chiplet_3d',
      memoryTier: 'hbm3e_class',
      msrpMultiplier: 1.05,
      allocation: 'cloud',
    });
    expect(skuRes.ok).toBe(true);
    expect(skuRes.state.skus[0]?.architecture.codename).toBe('Helios-GX 100');
  });

  it('couples 8 upstream materials, 3 logistics lanes, ESD tiers, and 7 backroom shadow deals', () => {
    let s = createInitialState({ regionId: 'desert-subsidy', seed: 808 });
    s = { ...s, cashM: 600 };
    expect(s.supplyChain.length).toBe(8);

    s = manageSupplyMaterial(s, 'hbm_stacks', 'dual_source').state;
    s = manageSupplyMaterial(s, 'hbm_stacks', 'stockpile').state;
    s = manageSupplyMaterial(s, 'euv_photoresist', 'vertical_integrate').state;
    expect(s.supplyChain.find((m) => m.id === 'hbm_stacks')?.dualSourced).toBe(true);
    expect(s.supplyChain.find((m) => m.id === 'euv_photoresist')?.verticalIntegrated).toBe(true);

    s = setTransitLane(s, 'air_freight');
    expect(s.logistics.activeLane).toBe('air_freight');
    const esd = upgradeEsdPackaging(s);
    expect(esd.ok).toBe(true);
    expect(esd.state.logistics.esdCleanroomPackagingTier).toBe(2);

    const deal = executeBackroomDeal(esd.state, 'gray_shell_routing');
    expect(deal.ok).toBe(true);
    expect(deal.state.auditHeat).toBeGreaterThan(0);

    const hush = executeBackroomDeal(deal.state, 'nda_hush_settlement');
    expect(hush.ok).toBe(true);
    expect(hush.state.auditHeat).toBeLessThan(deal.state.auditHeat);
  });

  it('links every new tech, corp, op, compute class, material, backroom deal, and character to valid Fabipedia entries (56 total)', () => {
    expect(FABIPEDIA_ENTRIES.length).toBe(56);
    const s = createInitialState({ regionId: 'pacific-island', seed: 909 });
    for (const t of TECH_TREE) expect(FABIPEDIA_BY_ID[t.fabipediaId]).toBeDefined();
    for (const c of s.corps) expect(FABIPEDIA_BY_ID[c.fabipediaId]).toBeDefined();
    for (const op of COVERT_OP_LIST) expect(FABIPEDIA_BY_ID[op.fabipediaId]).toBeDefined();
    for (const ch of s.characters) expect(FABIPEDIA_BY_ID[ch.fabipediaId]).toBeDefined();
    for (const sc of s.scientists) expect(FABIPEDIA_BY_ID[sc.fabipediaId]).toBeDefined();
    for (const cc of COMPUTE_CLASS_LIST) expect(FABIPEDIA_BY_ID[cc.fabipediaId]).toBeDefined();
    for (const m of s.supplyChain) expect(FABIPEDIA_BY_ID[m.fabipediaId]).toBeDefined();
    for (const b of BACKROOM_DEAL_LIST) expect(FABIPEDIA_BY_ID[b.fabipediaId]).toBeDefined();
  });
});
