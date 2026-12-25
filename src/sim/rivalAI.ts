import type { MegaCorpState } from './corps';
import type { MacroEconomyState } from './macro';
import { getMacroModifiers } from './macro';
import { nextRngStep } from './prng';
import type { ScientistProfile } from './scientists';
import type { MaterialChannelState } from './supplyChain';

export type RivalDoctrine =
  | 'Leading-Edge Pursuer'
  | 'Cost Leader'
  | 'Vertical Monopolist'
  | 'Patent Litigant'
  | 'Defense Hawk'
  | 'Aggressive Acquirer';

export type RivalActionKind =
  | 'expand_capacity'
  | 'launch_sku'
  | 'price_war'
  | 'poach_scientist'
  | 'supplier_bid'
  | 'cross_license'
  | 'covert_probe'
  | 'hostile_share_buy';

export interface WorldWireItem {
  id: string;
  quarter: number;
  corpId: string;
  corpName: string;
  doctrine: RivalDoctrine;
  action: RivalActionKind;
  headline: string;
  detail: string;
  coachReaction: string;
  counterMoveHint: string;
  severity: 'info' | 'opportunity' | 'warning' | 'danger';
  fabipediaId: string;
}

export const DEFAULT_CORP_DOCTRINES: Record<string, RivalDoctrine> = {
  formosa_foundry: 'Leading-Edge Pursuer',
  kestrel_silicon: 'Cost Leader',
  hana_semi: 'Patent Litigant',
  byteforge_fab: 'Aggressive Acquirer',
  vanguard_litho: 'Vertical Monopolist',
  nordic_minerals: 'Vertical Monopolist',
  novacore_labs: 'Aggressive Acquirer',
  aethermind: 'Leading-Edge Pursuer',
  stratacloud: 'Cost Leader',
  ironcrest_defense: 'Defense Hawk',
  aegis_orbital: 'Defense Hawk',
  lumen_photonics: 'Leading-Edge Pursuer',
  helvetia_cryo: 'Vertical Monopolist',
  synapse_robotics: 'Cost Leader',
  selene_foundry: 'Aggressive Acquirer',
};

export interface RivalAIStepResult {
  nextCorps: MegaCorpState[];
  nextScientists: ScientistProfile[];
  nextSupplyChain: MaterialChannelState[];
  worldWire: WorldWireItem[];
  playerRdBonus: number;
  playerRevenueMultDelta: number; // e.g. -0.05 during rival price war
  playerTensionDelta: number;
  nextRngState: number;
}

function scoreAction(
  corp: MegaCorpState,
  doctrine: RivalDoctrine,
  action: RivalActionKind,
  macro: MacroEconomyState,
  playerAuditHeat: number,
  playerMarketShare: number,
  noise: number,
): number {
  let score = 20 + noise * 22;

  if (action === 'expand_capacity') {
    if (doctrine === 'Leading-Edge Pursuer') score += 26;
    if (macro.phase === 'ai_surge' || macro.phase === 'smartphone_boom') score += 16;
    if (corp.cashM < 180) score -= 22;
  } else if (action === 'launch_sku') {
    if (doctrine === 'Leading-Edge Pursuer' || corp.sector === 'ai_cloud') score += 24;
    if (macro.phase === 'crypto_gpu_spike' || macro.phase === 'ai_surge') score += 18;
  } else if (action === 'price_war') {
    if (doctrine === 'Cost Leader') score += 30;
    if (macro.phase === 'inventory_glut') score += 22;
    if (playerMarketShare > 24) score += 12;
    if (playerMarketShare >= 36) score += 14;
  } else if (action === 'poach_scientist') {
    if (doctrine === 'Leading-Edge Pursuer' || doctrine === 'Aggressive Acquirer') score += 20;
    if (corp.attitude < 0) score += 10;
    if (playerMarketShare >= 36) score += 12;
  } else if (action === 'supplier_bid') {
    if (doctrine === 'Vertical Monopolist') score += 30;
    if (macro.phase === 'ai_surge') score += 12;
    if (playerMarketShare >= 38) score += 10;
  } else if (action === 'cross_license') {
    if (doctrine === 'Patent Litigant') score += 26;
    if (corp.attitude >= 15) score += 16;
    if (playerMarketShare >= 36) score += 10;
  } else if (action === 'covert_probe') {
    if (doctrine === 'Aggressive Acquirer' || doctrine === 'Defense Hawk') score += 18;
    if (playerAuditHeat >= 40) score += 22;
    if (corp.attitude < -15) score += 12;
    if (playerMarketShare >= 40) score += 10;
  } else if (action === 'hostile_share_buy') {
    if (doctrine === 'Aggressive Acquirer') score += 28;
    if (macro.phase === 'inventory_glut') score += 18;
    if (corp.cashM < 280) score -= 35;
  }

  return score;
}

const ALL_ACTIONS: RivalActionKind[] = [
  'expand_capacity',
  'launch_sku',
  'price_war',
  'poach_scientist',
  'supplier_bid',
  'cross_license',
  'covert_probe',
  'hostile_share_buy',
];

/**
 * Deterministic utility-scoring AI agent loop for all independent corporations.
 * Picks top 2-3 high-signal quarterly World Wire moves so players get crisp strategic telemetry
 * without noisy spam, and prevents runaway unbeatable rival monopolies.
 */
export function stepRivalAIQuarter(params: {
  corps: readonly MegaCorpState[];
  scientists: readonly ScientistProfile[];
  supplyChain: readonly MaterialChannelState[];
  macro: MacroEconomyState;
  quarter: number;
  rngState: number;
  playerAuditHeat: number;
  playerMarketShare: number;
  difficulty?: 'cozy' | 'standard' | 'mogul';
  honeytrapActive: boolean;
  nonPoachActive: boolean;
  doctrineOverrides?: Record<string, RivalDoctrine>;
  actThresholdBonus?: number;
}): RivalAIStepResult {
  let rng = params.rngState;
  const macroMod = getMacroModifiers(params.macro);

  const nextCorps = params.corps.map((c) => ({ ...c }));
  const nextScientists = params.scientists.map((s) => ({ ...s }));
  const nextSupplyChain = params.supplyChain.map((m) => ({ ...m }));

  let playerRdBonus = 0;
  let playerRevenueMultDelta = 0;
  let playerTensionDelta = 0;

  const candidates: { priority: number; item: WorldWireItem }[] = [];

  // Apply macro downturn distress pressure smoothly to independent corps
  for (const corp of nextCorps) {
    if (corp.acquiredByPlayer) continue;
    const rMacro = nextRngStep(rng);
    rng = rMacro.nextState;

    if (macroMod.rivalDistressBias > 0 && rMacro.value < macroMod.rivalDistressBias) {
      corp.distressed = true;
      corp.marketCapM = Math.max(95, Math.round(corp.marketCapM * 0.92));
      corp.sharePrice = Number(Math.max(12, corp.sharePrice * 0.92).toFixed(1));
    }

    // Soft anti-monopoly ceiling so no rival becomes an unbeatable god-corp
    if (corp.marketCapM > 1050) {
      corp.marketCapM = Math.round(corp.marketCapM * 0.97);
    }

    const doctrine =
      params.doctrineOverrides?.[corp.id] ??
      DEFAULT_CORP_DOCTRINES[corp.id] ??
      'Leading-Edge Pursuer';

    // Score actions deterministically for this corp
    let bestAction: RivalActionKind = 'expand_capacity';
    let bestScore = -999;
    for (const act of ALL_ACTIONS) {
      const rAct = nextRngStep(rng);
      rng = rAct.nextState;
      const sc = scoreAction(
        corp,
        doctrine,
        act,
        params.macro,
        params.playerAuditHeat,
        params.playerMarketShare,
        rAct.value,
      );
      if (sc > bestScore) {
        bestScore = sc;
        bestAction = act;
      }
    }

    // Mogul rivals actively apply stronger price-war & poaching pressure so late game stays tense!
    const baseThreshold =
      params.difficulty === 'mogul' ? 0.56 : params.difficulty === 'cozy' ? 0.28 : 0.42;
    const actThreshold = Math.min(0.85, baseThreshold + (params.actThresholdBonus ?? 0));
    const rActChance = nextRngStep(rng);
    rng = rActChance.nextState;
    if (rActChance.value > actThreshold) continue;

    let item: WorldWireItem | null = null;
    if (bestAction === 'expand_capacity') {
      corp.cashM = Math.max(40, Number((corp.cashM - 24).toFixed(1)));
      corp.marketCapM = Math.min(1250, Math.round(corp.marketCapM * 1.04));
      item = {
        id: `wire_${params.quarter}_${corp.id}_exp`,
        quarter: params.quarter,
        corpId: corp.id,
        corpName: corp.name,
        doctrine,
        action: bestAction,
        headline: `${corp.name} breaks ground on new cleanroom shell`,
        detail: `Following its ${doctrine} doctrine, ${corp.name} expanded fab capacity (+4% valuation).`,
        coachReaction: 'Dr. Maya Lin: Keep upgrading our Litho Bays and Packaging to hold share.',
        counterMoveHint: 'Upgrade a Litho Bay or launch a fresh SKU to stay ahead.',
        severity: 'info',
        fabipediaId: 'm5_rival_doctrines',
      };
    } else if (bestAction === 'launch_sku') {
      corp.marketCapM = Math.min(1250, Math.round(corp.marketCapM * 1.05));
      item = {
        id: `wire_${params.quarter}_${corp.id}_sku`,
        quarter: params.quarter,
        corpId: corp.id,
        corpName: corp.name,
        doctrine,
        action: bestAction,
        headline: `${corp.name} launches competing ${corp.node} flagship chip`,
        detail: `${corp.name} debuted a new product architecture targeting cloud & consumer buyers.`,
        coachReaction: 'Dr. Maya Lin: Time to tape out a 3D chiplet SKU to reclaim the Benchmark Crown!',
        counterMoveHint: 'Open Empire → Silicon & SKUs to tape out a higher-bin product.',
        severity: 'warning',
        fabipediaId: 'm4_benchmark_wars',
      };
    } else if (bestAction === 'price_war') {
      corp.cashM = Math.max(30, Number((corp.cashM - 18).toFixed(1)));
      playerRevenueMultDelta = Math.max(-0.08, playerRevenueMultDelta - 0.04);
      item = {
        id: `wire_${params.quarter}_${corp.id}_pw`,
        quarter: params.quarter,
        corpId: corp.id,
        corpName: corp.name,
        doctrine,
        action: bestAction,
        headline: `${corp.name} sparks wafer price war (-4% margin pressure)`,
        detail: `${corp.name} slashed mature-node quotes to defend utilization during the current cycle.`,
        coachReaction: 'Dr. Maya Lin: High yield beats cheap pricing—keep defects low or shrink node!',
        counterMoveHint: 'Focus on leading-edge nodes or Trusted Foundry defense contracts.',
        severity: 'warning',
        fabipediaId: 'm5_price_wars',
      };
    } else if (bestAction === 'poach_scientist') {
      const targetSci = nextScientists.find((s) => s.recruited && !s.poachAlertActive);
      if (targetSci && !params.nonPoachActive) {
        targetSci.poachAlertActive = true;
        targetSci.poachingRisk = Math.min(95, targetSci.poachingRisk + 14);
        item = {
          id: `wire_${params.quarter}_${corp.id}_poach`,
          quarter: params.quarter,
          corpId: corp.id,
          corpName: corp.name,
          doctrine,
          action: bestAction,
          headline: `${corp.name} bids to poach ${targetSci.name}!`,
          detail: `Headhunters from ${corp.name} offered a massive equity grant to lure ${targetSci.name}.`,
          coachReaction: `Dr. Maya Lin: Counter-offer ${targetSci.name} in Empire → People or sign a Non-Poach Pact!`,
          counterMoveHint: 'Open Empire → People → Scientists and click Counter Poach.',
          severity: 'danger',
          fabipediaId: 'm4_scientists_rd',
        };
      }
    } else if (bestAction === 'supplier_bid') {
      const vulnMat = nextSupplyChain.find((m) => !m.verticalIntegrated && !m.dualSourced && m.disruptedQuarters === 0);
      if (vulnMat) {
        vulnMat.disruptedQuarters = 1;
        item = {
          id: `wire_${params.quarter}_${corp.id}_sup`,
          quarter: params.quarter,
          corpId: corp.id,
          corpName: corp.name,
          doctrine,
          action: bestAction,
          headline: `${corp.name} locks up spot ${vulnMat.nickname} allocation`,
          detail: `${corp.name} outbid spot buyers for ${vulnMat.name}, tightening 1-quarter supply.`,
          coachReaction: `Dr. Maya Lin: Dual-sourcing or stockpiling ${vulnMat.nickname} shields us from bids!`,
          counterMoveHint: 'Open Empire → Supply & Logistics to dual-source or stockpile.',
          severity: 'warning',
          fabipediaId: 'm5_strategic_stockpiles',
        };
      }
    } else if (bestAction === 'cross_license') {
      corp.attitude = Math.min(100, corp.attitude + 6);
      playerRdBonus += 4;
      item = {
        id: `wire_${params.quarter}_${corp.id}_xl`,
        quarter: params.quarter,
        corpId: corp.id,
        corpName: corp.name,
        doctrine,
        action: bestAction,
        headline: `${corp.name} shares open metrology standards (+4 R&D)`,
        detail: `Industry cross-licensing eased patent friction and lifted sector R&D momentum.`,
        coachReaction: 'Dr. Maya Lin: Friendly cross-licensing gives us free R&D and calmer trade.',
        counterMoveHint: 'Check Empire → Corps & M&A for new partnership deals.',
        severity: 'opportunity',
        fabipediaId: 'corp_foundry_ecosystem',
      };
    } else if (bestAction === 'covert_probe') {
      if (params.honeytrapActive) {
        playerRdBonus += 8;
        item = {
          id: `wire_${params.quarter}_${corp.id}_trap`,
          quarter: params.quarter,
          corpId: corp.id,
          corpName: corp.name,
          doctrine,
          action: bestAction,
          headline: `Honeytrap caught ${corp.name} spy probe! (+8 R&D)`,
          detail: `Our decoy blueprints exposed ${corp.name}'s recon team and yielded counter-intel insights.`,
          coachReaction: 'Dr. Maya Lin: Brilliant defense! Our Honeytrap turned their espionage against them.',
          counterMoveHint: 'Keep Counter-Intel Honeytrap active when Audit Heat is elevated.',
          severity: 'opportunity',
          fabipediaId: 'corp_counter_intel',
        };
      } else if (params.playerAuditHeat >= 45) {
        playerTensionDelta += 3;
        item = {
          id: `wire_${params.quarter}_${corp.id}_leak`,
          quarter: params.quarter,
          corpId: corp.id,
          corpName: corp.name,
          doctrine,
          action: bestAction,
          headline: `${corp.name} whispers player backroom rumors to regulators`,
          detail: `Elevated Audit Heat allowed ${corp.name} lobbyists to stir +3 geopolitical tension.`,
          coachReaction: 'Dr. Maya Lin: Cool our Audit Exposure or arm a Honeytrap in Covert & Backroom!',
          counterMoveHint: 'Run NDA Hush Settlement or Counter-Intel Honeytrap.',
          severity: 'danger',
          fabipediaId: 'm4_whistleblower_audits',
        };
      }
    } else if (bestAction === 'hostile_share_buy') {
      corp.posture = 'Hostile Bidder';
      item = {
        id: `wire_${params.quarter}_${corp.id}_buy`,
        quarter: params.quarter,
        corpId: corp.id,
        corpName: corp.name,
        doctrine,
        action: bestAction,
        headline: `${corp.name} builds M&A war chest ($${Math.round(corp.cashM)}M)`,
        detail: `Analysts flag ${corp.name} stalking distressed semiconductor rivals during market shifts.`,
        coachReaction: 'Dr. Maya Lin: Keep cash above $130M or acquire distressed rivals before they do!',
        counterMoveHint: 'Maintain cash buffer or buy 15-30% defensive stakes in key suppliers.',
        severity: 'warning',
        fabipediaId: 'm5_antitrust_breakups',
      };
    }

    if (item) {
      candidates.push({ priority: bestScore + (item.severity === 'danger' ? 20 : 0), item });
    }
  }

  // Keep only the top 3 highest-signal moves per quarter for a crisp, readable World Wire
  candidates.sort((a, b) => b.priority - a.priority);
  const worldWire = candidates.slice(0, 3).map((c) => c.item);

  return {
    nextCorps,
    nextScientists,
    nextSupplyChain,
    worldWire,
    playerRdBonus,
    playerRevenueMultDelta,
    playerTensionDelta,
    nextRngState: rng,
  };
}
