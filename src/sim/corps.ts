import { nextRngStep } from './prng';
import type { GameState, NodeTier } from './types';
import { NODE_ORDER } from './yieldPhysics';

export type CorpSector = 'foundry' | 'optics_supply' | 'ai_cloud' | 'defense_space';
export type CorpPosture = 'Rival' | 'Partner' | 'Hostile Bidder' | 'Rush Buyer';

export interface CorpDeal {
  id: string;
  corpId: string;
  corpName: string;
  kind: 'supply_contract' | 'joint_venture' | 'cofund_rd' | 'rush_order' | 'cross_license';
  title: string;
  nickname: string;
  description: string;
  costCashM: number;
  rewardCashM: number;
  rewardRd: number;
  attitudeDelta: number;
  tensionDelta: number;
  defectMult?: number;
  durationQuarters: number;
  fabipediaId: string;
}

export interface MegaCorpState {
  id: string;
  name: string;
  nickname: string;
  sector: CorpSector;
  tagline: string;
  fabipediaId: string;
  cashM: number;
  node: NodeTier;
  yieldPct: number;
  sharePrice: number;
  marketCapM: number;
  attitude: number; // -100..+100
  posture: CorpPosture;
  playerStakePct: number; // 0..100
  acquiredByPlayer: boolean;
  supplierPriorityLock: boolean;
  distressed: boolean;
  sabotageQuarters: number;
  prHitQuarters: number;
  perkSummary: string;
}

export interface IncomingTakeoverBid {
  corpId: string;
  corpName: string;
  offerPremiumPct: number;
  threatLevel: 'medium' | 'high';
  quarter: number;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

export function createInitialCorps(): MegaCorpState[] {
  return [
    {
      id: 'formosa_foundry',
      name: 'Formosa Foundry',
      nickname: 'Island Titan',
      sector: 'foundry',
      tagline: 'High-yield leading-edge rival dominating mobile & AI silicon.',
      fabipediaId: 'corp_foundry_ecosystem',
      cashM: 520,
      node: '14nm',
      yieldPct: 81,
      sharePrice: 92,
      marketCapM: 640,
      attitude: -18,
      posture: 'Rival',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: +25% wafer output & +8% market share appeal.',
    },
    {
      id: 'kestrel_silicon',
      name: 'Kestrel Silicon',
      nickname: 'Agile Underdog',
      sector: 'foundry',
      tagline: 'Mid-tier regional foundry vulnerable to cash crunches—prime M&A target.',
      fabipediaId: 'corp_antitrust_ma',
      cashM: 185,
      node: '28nm',
      yieldPct: 71,
      sharePrice: 36,
      marketCapM: 210,
      attitude: 5,
      posture: 'Rival',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: +15% wafer output & +10 packaging capacity.',
    },
    {
      id: 'hana_semi',
      name: 'Hana Semi',
      nickname: 'Memory & Stack Ally',
      sector: 'foundry',
      tagline: 'Collaborative memory & 3D interposer house open to joint ventures.',
      fabipediaId: 'tech_3d_packaging',
      cashM: 310,
      node: '14nm',
      yieldPct: 76,
      sharePrice: 54,
      marketCapM: 340,
      attitude: 28,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: +28% 3D packaging throughput & +6 R&D/qtr.',
    },
    {
      id: 'byteforge_fab',
      name: 'ByteForge Fab',
      nickname: 'Aggressive Raider',
      sector: 'foundry',
      tagline: 'State-backed expansionist fab known for price wars and hostile bids.',
      fabipediaId: 'corp_poison_pill',
      cashM: 460,
      node: '14nm',
      yieldPct: 72,
      sharePrice: 68,
      marketCapM: 450,
      attitude: -38,
      posture: 'Hostile Bidder',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: +18% wafer output & eliminates hostile raiding risk.',
    },
    {
      id: 'vanguard_litho',
      name: 'Vanguard Litho',
      nickname: 'Mirror Monopolist',
      sector: 'optics_supply',
      tagline: 'Sole builder of ultra-flat extreme-ultraviolet mirror optics.',
      fabipediaId: 'corp_optics_monopoly',
      cashM: 410,
      node: '5nm',
      yieldPct: 86,
      sharePrice: 84,
      marketCapM: 520,
      attitude: 18,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: '30%+ Stake locks Priority Optics (-8% defects); Acquisition: -14% defects & +12 R&D/qtr.',
    },
    {
      id: 'nordic_minerals',
      name: 'Nordic Minerals',
      nickname: 'Pure Gas Refiner',
      sector: 'optics_supply',
      tagline: 'Supplies ultra-pure neon, quartz crucibles, and rare-earth precursors.',
      fabipediaId: 'corp_vertical_integration',
      cashM: 220,
      node: '28nm',
      yieldPct: 82,
      sharePrice: 40,
      marketCapM: 240,
      attitude: 22,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: '30%+ Stake locks Supply Priority (-40% embargo hit); Acquisition: -10% upkeep & +10% UPW.',
    },
    {
      id: 'novacore_labs',
      name: 'NovaCore Compute',
      nickname: 'AI GPU Giant',
      sector: 'ai_cloud',
      tagline: 'Hungry AI accelerator architect paying top dollar for rush wafer lots.',
      fabipediaId: 'corp_foundry_ecosystem',
      cashM: 680,
      node: '7nm',
      yieldPct: 85,
      sharePrice: 112,
      marketCapM: 760,
      attitude: 20,
      posture: 'Rush Buyer',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Rush orders & high dividends; Acquisition: +16% wafer revenue.',
    },
    {
      id: 'aethermind',
      name: 'AetherMind',
      nickname: 'Frontier AI Lab',
      sector: 'ai_cloud',
      tagline: 'Co-funds custom 3nm/2nm accelerator R&D with clean foundries.',
      fabipediaId: 'region_foundry_econ',
      cashM: 390,
      node: '5nm',
      yieldPct: 80,
      sharePrice: 74,
      marketCapM: 460,
      attitude: 30,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Co-funded R&D deals; Acquisition: +14 R&D/qtr & +6% market share.',
    },
    {
      id: 'stratacloud',
      name: 'StrataCloud',
      nickname: 'Global Cloud Buyer',
      sector: 'ai_cloud',
      tagline: 'Hyperscale cloud infrastructure giant negotiating high-volume server silicon.',
      fabipediaId: 'm5_demand_forecasting',
      cashM: 510,
      node: '7nm',
      yieldPct: 82,
      sharePrice: 82,
      marketCapM: 540,
      attitude: 18,
      posture: 'Rush Buyer',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'High-volume cloud orders; Acquisition: +10% revenue & +4% share.',
    },
    {
      id: 'ironcrest_defense',
      name: 'Ironcrest Defense',
      nickname: 'Mil-Spec Prime',
      sector: 'defense_space',
      tagline: 'Trusted aerospace contractor buying rad-hard avionics silicon.',
      fabipediaId: 'defense_trusted_foundry',
      cashM: 440,
      node: '14nm',
      yieldPct: 84,
      sharePrice: 66,
      marketCapM: 420,
      attitude: 14,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'High-margin defense orders; Acquisition: +$22M/qtr defense revenue & tariff shield.',
    },
    {
      id: 'aegis_orbital',
      name: 'Aegis Orbital',
      nickname: 'Space Launch Partner',
      sector: 'defense_space',
      tagline: 'Operates LEO satellite constellations and heavy-lift orbital launch pads.',
      fabipediaId: 'space_leo_constellations',
      cashM: 340,
      node: '7nm',
      yieldPct: 79,
      sharePrice: 58,
      marketCapM: 350,
      attitude: 24,
      posture: 'Rush Buyer',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Boosts Orbital Launch success +15% when Partner/Owned; cuts launch cost.',
    },
  ];
}

export function createFrontierCorps(): MegaCorpState[] {
  return [
    {
      id: 'lumen_photonics',
      name: 'Lumen Photonics',
      nickname: 'Optical Laser Pioneer',
      sector: 'optics_supply',
      tagline: 'Silicon waveguides & co-packaged optical switch innovator breaking the copper wall.',
      fabipediaId: 'exp1_silicon_photonics',
      cashM: 380,
      node: '2nm',
      yieldPct: 82,
      sharePrice: 74,
      marketCapM: 460,
      attitude: 22,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: +16% packaging throughput & +10 R&D/qtr optical synergy.',
    },
    {
      id: 'helvetia_cryo',
      name: 'Helvetia Cryo-Systems',
      nickname: 'Milli-Kelvin Specialists',
      sector: 'optics_supply',
      tagline: 'Alpine dilution refrigerators and cryo-CMOS quantum packaging leaders.',
      fabipediaId: 'exp1_dilution_cryo',
      cashM: 320,
      node: '1.4nm',
      yieldPct: 84,
      sharePrice: 68,
      marketCapM: 410,
      attitude: 18,
      posture: 'Partner',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: -8% thermal defects & +12 R&D/qtr cryogenic edge.',
    },
    {
      id: 'synapse_robotics',
      name: 'Synapse Robotics',
      nickname: 'Autonomous Fleet Buyer',
      sector: 'ai_cloud',
      tagline: 'Global robotics & edge automation titan procuring neuromorphic spiking chips.',
      fabipediaId: 'exp1_neuromorphic_spiking',
      cashM: 470,
      node: '3nm',
      yieldPct: 80,
      sharePrice: 79,
      marketCapM: 510,
      attitude: 15,
      posture: 'Rush Buyer',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'High-volume neuromorphic contracts; Acquisition: +12% revenue & +5% share.',
    },
    {
      id: 'selene_foundry',
      name: 'Selene Vacuum Foundry',
      nickname: 'Cislunar Challenger',
      sector: 'defense_space',
      tagline: 'Rival deep-space consortium prospecting lunar regolith silicon ridges.',
      fabipediaId: 'exp1_lunar_regolith',
      cashM: 410,
      node: '1.4nm',
      yieldPct: 86,
      sharePrice: 84,
      marketCapM: 520,
      attitude: -12,
      posture: 'Rival',
      playerStakePct: 0,
      acquiredByPlayer: false,
      supplierPriorityLock: false,
      distressed: false,
      sabotageQuarters: 0,
      prHitQuarters: 0,
      perkSummary: 'Acquisition: +18% wafer output & cislunar vacuum yield boost.',
    },
  ];
}

function derivePosture(corp: MegaCorpState): CorpPosture {
  if (corp.acquiredByPlayer) return 'Partner';
  if (corp.sector === 'ai_cloud' && corp.attitude >= -5) {
    return corp.id === 'novacore_labs' ? 'Rush Buyer' : 'Partner';
  }
  if (corp.sector === 'defense_space' && corp.attitude >= 0) {
    return corp.id === 'aegis_orbital' ? 'Rush Buyer' : 'Partner';
  }
  if (corp.attitude <= -30 && corp.cashM >= 320 && !corp.distressed) {
    return 'Hostile Bidder';
  }
  if (corp.attitude >= 22) return 'Partner';
  return 'Rival';
}

export function stepCorporationsQuarter(
  corps: readonly MegaCorpState[],
  rngState: number,
  quarter: number,
  playerCashM: number,
  playerMarketShare: number,
  playerTension: number,
  existingBid: IncomingTakeoverBid | null,
): {
  nextCorps: MegaCorpState[];
  nextDeals: CorpDeal[];
  dividendsM: number;
  incomingBid: IncomingTakeoverBid | null;
  nextRngState: number;
} {
  let rng = rngState;
  let dividendsM = 0;
  let incomingBid = existingBid;

  const nextCorps = corps.map((c) => {
    const r1 = nextRngStep(rng);
    rng = r1.nextState;
    const r2 = nextRngStep(rng);
    rng = r2.nextState;

    const sabotaged = c.sabotageQuarters > 0;
    const prHit = c.prHitQuarters > 0;

    // Simplified AI corp simulation: yield, cashflow, occasional node advance, valuation
    const yieldDrift = (r1.value - 0.48) * 4.5 + (sabotaged ? -7.5 : 0.8);
    const nextYield = Number(clamp(c.yieldPct + yieldDrift, 42, 95).toFixed(1));

    const cashDelta =
      (nextYield - 66) * 1.45 +
      (r2.value - 0.46) * 24 +
      (sabotaged ? -32 : 0) +
      (prHit ? -18 : 0);
    const nextCash = Number(clamp(c.cashM + cashDelta, 25, 1600).toFixed(1));

    // Occasional AI node advancement for active rivals
    let nextNode = c.node;
    const curNodeIdx = NODE_ORDER.indexOf(c.node);
    if (
      !c.acquiredByPlayer &&
      c.sector === 'foundry' &&
      quarter > 4 &&
      quarter % 7 === 0 &&
      curNodeIdx < NODE_ORDER.length - 2 &&
      nextCash > 260 &&
      r1.value > 0.45
    ) {
      nextNode = NODE_ORDER[curNodeIdx + 1] ?? c.node;
    }

    // Valuation & share price respond to yield, cash, PR leaks & distress
    const distressed = !c.acquiredByPlayer && (nextCash < 145 || nextYield < 62 || prHit);
    const prMult = prHit ? 0.78 : 1.0;
    const baseCap = Math.max(
      95,
      (nextCash * 0.75 + nextYield * 3.8 + (NODE_ORDER.indexOf(nextNode) + 1) * 42) * prMult,
    );
    const nextMarketCap = Number(clamp(c.marketCapM * 0.72 + baseCap * 0.28, 95, 1400).toFixed(0));
    const nextSharePrice = Number(clamp(nextMarketCap / 6.8, 12, 220).toFixed(1));

    // Attitude gently reflects player tension and player equity stake
    let attDelta = 0;
    if (playerTension > 65 && c.sector !== 'defense_space') attDelta -= 1.4;
    if (c.playerStakePct >= 15) attDelta += 0.8;
    if (c.sector === 'foundry' && playerMarketShare > 28 && !c.acquiredByPlayer) attDelta -= 1.2;
    const nextAttitude = Number(clamp(c.attitude + attDelta, -100, 100).toFixed(0));

    // Quarterly dividends from minority stakes (or full ownership bonus)
    if (c.playerStakePct > 0) {
      const div = (nextMarketCap * 0.014) * (c.playerStakePct / 100);
      dividendsM += div;
    }

    const updated: MegaCorpState = {
      ...c,
      cashM: nextCash,
      node: nextNode,
      yieldPct: nextYield,
      marketCapM: nextMarketCap,
      sharePrice: nextSharePrice,
      attitude: nextAttitude,
      distressed,
      sabotageQuarters: Math.max(0, c.sabotageQuarters - 1),
      prHitQuarters: Math.max(0, c.prHitQuarters - 1),
      posture: 'Rival',
    };
    updated.posture = derivePosture(updated);
    return updated;
  });

  // Check if a Hostile Bidder launches an unsolicited takeover bid on the player
  if (!incomingBid && quarter >= 8 && playerCashM < 130) {
    const bidder = nextCorps.find(
      (c) => !c.acquiredByPlayer && c.posture === 'Hostile Bidder' && c.cashM >= 380,
    );
    if (bidder) {
      const roll = nextRngStep(rng);
      rng = roll.nextState;
      if (roll.value < 0.22) {
        incomingBid = {
          corpId: bidder.id,
          corpName: bidder.name,
          offerPremiumPct: 24,
          threatLevel: playerCashM < 60 ? 'high' : 'medium',
          quarter,
        };
      }
    }
  }

  // Generate 3 fresh dynamic quarterly deals from friendly/buyer corps
  const eligibleDealCorps = nextCorps.filter((c) => !c.acquiredByPlayer && c.attitude > -40);
  const nextDeals: CorpDeal[] = [];
  for (let i = 0; i < Math.min(3, eligibleDealCorps.length); i++) {
    const pick = nextRngStep(rng);
    rng = pick.nextState;
    const corp = eligibleDealCorps[Math.floor(pick.value * eligibleDealCorps.length)]!;
    if (nextDeals.some((d) => d.corpId === corp.id)) continue;

    if (corp.sector === 'ai_cloud' || corp.posture === 'Rush Buyer') {
      nextDeals.push({
        id: `deal_${quarter}_${corp.id}_rush`,
        corpId: corp.id,
        corpName: corp.name,
        kind: 'rush_order',
        title: `${corp.name} Priority Wafer Lot`,
        nickname: 'Rush Cash Contract',
        description: `Commit expedited wafers to ${corp.name} for immediate cash and goodwill.`,
        costCashM: 0,
        rewardCashM: 42,
        rewardRd: 4,
        attitudeDelta: 10,
        tensionDelta: 1,
        defectMult: 1.08,
        durationQuarters: 2,
        fabipediaId: 'corp_foundry_ecosystem',
      });
    } else if (corp.sector === 'optics_supply') {
      nextDeals.push({
        id: `deal_${quarter}_${corp.id}_supply`,
        corpId: corp.id,
        corpName: corp.name,
        kind: 'supply_contract',
        title: `${corp.name} Precision Supply Pact`,
        nickname: 'Priority Parts Lock',
        description: `Pre-book certified ultra-pure materials from ${corp.name} to cut defects for 3 quarters.`,
        costCashM: 22,
        rewardCashM: 0,
        rewardRd: 6,
        attitudeDelta: 12,
        tensionDelta: -2,
        defectMult: 0.9,
        durationQuarters: 3,
        fabipediaId: 'corp_vertical_integration',
      });
    } else if (corp.sector === 'defense_space') {
      nextDeals.push({
        id: `deal_${quarter}_${corp.id}_jv`,
        corpId: corp.id,
        corpName: corp.name,
        kind: 'joint_venture',
        title: `${corp.name} Rad-Hard Co-Design`,
        nickname: 'Aerospace Co-Lab',
        description: `Co-engineer radiation-shielded packaging with ${corp.name} for cash + R&D.`,
        costCashM: 12,
        rewardCashM: 28,
        rewardRd: 14,
        attitudeDelta: 12,
        tensionDelta: 2,
        durationQuarters: 2,
        fabipediaId: 'defense_rad_hard',
      });
    } else {
      nextDeals.push({
        id: `deal_${quarter}_${corp.id}_xlic`,
        corpId: corp.id,
        corpName: corp.name,
        kind: 'cross_license',
        title: `${corp.name} Process Cross-License`,
        nickname: 'Shared Recipe Swap',
        description: `Exchange metrology recipes with ${corp.name} to gain R&D and lower diplomatic friction.`,
        costCashM: 18,
        rewardCashM: 0,
        rewardRd: 18,
        attitudeDelta: 14,
        tensionDelta: -3,
        defectMult: 0.94,
        durationQuarters: 2,
        fabipediaId: 'corp_foundry_ecosystem',
      });
    }
  }

  return {
    nextCorps,
    nextDeals,
    dividendsM: Number(dividendsM.toFixed(1)),
    incomingBid,
    nextRngState: rng,
  };
}

export function getOwnedCorpBonuses(corps: readonly MegaCorpState[]) {
  let waferOutputMult = 1.0;
  let packagingMult = 1.0;
  let defectMult = 1.0;
  let bonusRdPerQuarter = 0;
  let revenueMult = 1.0;
  let upkeepMult = 1.0;
  let upwMult = 1.0;
  let marketShareCapBonus = 0;
  let defenseCashPerQuarter = 0;
  let supplyMitigationBonus = 0;
  let launchSuccessBonus = 0;
  let ownedCount = 0;
  let ownedFoundryCount = 0;

  for (const c of corps) {
    // Minority stake supplier priority locks at >= 30%
    if (c.supplierPriorityLock && !c.acquiredByPlayer) {
      if (c.id === 'vanguard_litho') defectMult *= 0.92;
      if (c.id === 'nordic_minerals') supplyMitigationBonus += 0.35;
      if (c.id === 'lumen_photonics') packagingMult *= 1.1;
      if (c.id === 'helvetia_cryo') defectMult *= 0.94;
    }

    if (c.id === 'aegis_orbital' && (c.acquiredByPlayer || c.attitude >= 35 || c.playerStakePct >= 30)) {
      launchSuccessBonus += 0.15;
    }

    if (!c.acquiredByPlayer) continue;
    ownedCount++;
    if (c.sector === 'foundry') ownedFoundryCount++;

    switch (c.id) {
      case 'formosa_foundry':
        waferOutputMult *= 1.25;
        marketShareCapBonus += 8;
        break;
      case 'kestrel_silicon':
        waferOutputMult *= 1.15;
        packagingMult *= 1.15;
        break;
      case 'hana_semi':
        packagingMult *= 1.28;
        bonusRdPerQuarter += 6;
        break;
      case 'byteforge_fab':
        waferOutputMult *= 1.18;
        break;
      case 'vanguard_litho':
        defectMult *= 0.86;
        bonusRdPerQuarter += 12;
        break;
      case 'nordic_minerals':
        upkeepMult *= 0.9;
        upwMult *= 1.1;
        supplyMitigationBonus += 0.45;
        break;
      case 'novacore_labs':
        revenueMult *= 1.16;
        break;
      case 'aethermind':
        bonusRdPerQuarter += 14;
        marketShareCapBonus += 6;
        break;
      case 'stratacloud':
        revenueMult *= 1.1;
        marketShareCapBonus += 4;
        break;
      case 'ironcrest_defense':
        defenseCashPerQuarter += 22;
        break;
      case 'aegis_orbital':
        launchSuccessBonus += 0.12;
        bonusRdPerQuarter += 8;
        break;
      case 'lumen_photonics':
        packagingMult *= 1.16;
        bonusRdPerQuarter += 10;
        break;
      case 'helvetia_cryo':
        defectMult *= 0.92;
        bonusRdPerQuarter += 12;
        break;
      case 'synapse_robotics':
        revenueMult *= 1.12;
        marketShareCapBonus += 5;
        break;
      case 'selene_foundry':
        waferOutputMult *= 1.18;
        defectMult *= 0.94;
        break;
    }
  }

  return {
    waferOutputMult,
    packagingMult,
    defectMult,
    bonusRdPerQuarter,
    revenueMult,
    upkeepMult,
    upwMult,
    marketShareCapBonus,
    defenseCashPerQuarter,
    supplyMitigationBonus,
    launchSuccessBonus,
    ownedCount,
    ownedFoundryCount,
  };
}

export function acceptCorpDeal(
  state: GameState,
  dealId: string,
): { state: GameState; ok: boolean; error?: string } {
  if (state.status !== 'playing') return { state, ok: false, error: 'Campaign has ended.' };
  const deal = state.corpDeals.find((d) => d.id === dealId);
  if (!deal) return { state, ok: false, error: 'Deal is no longer available.' };
  if (state.cashM < deal.costCashM) {
    return { state, ok: false, error: `Need $${deal.costCashM}M for this deal.` };
  }

  const nextCorps = state.corps.map((c) =>
    c.id === deal.corpId
      ? { ...c, attitude: clamp(c.attitude + deal.attitudeDelta, -100, 100) }
      : c,
  );
  const nextEffects = [...state.activeEffects];
  if (deal.defectMult && deal.defectMult !== 1) {
    nextEffects.push({
      id: `deal_eff_${deal.id}`,
      sourceEventId: deal.corpId,
      label: deal.title,
      remainingQuarters: deal.durationQuarters,
      delayQuarters: 0,
      modifiers: { defectMultiplier: deal.defectMult },
    });
  }

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(deal.fabipediaId);

  return {
    ok: true,
    state: {
      ...state,
      cashM: Number((state.cashM - deal.costCashM + deal.rewardCashM).toFixed(1)),
      rdPoints: Number((state.rdPoints + deal.rewardRd).toFixed(1)),
      tension: Number(clamp(state.tension + deal.tensionDelta, 0, 100).toFixed(1)),
      corps: nextCorps,
      corpDeals: state.corpDeals.filter((d) => d.id !== dealId),
      activeEffects: nextEffects,
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_deal_${deal.id}`,
          x: 3,
          y: 2,
          text: deal.rewardCashM > 0 ? `+$${deal.rewardCashM}M Deal!` : `Pact Signed!`,
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
    },
  };
}
