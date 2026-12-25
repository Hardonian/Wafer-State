import type { MegaCorpState } from './corps';
import type { ProductSku } from './skus';
import type { DifficultyId, NodeTier } from './types';
import { NODE_ORDER } from './yieldPhysics';

export type MutatorId =
  | 'hyper_subsidy_era'
  | 'solar_storm_decade'
  | 'lean_bootstrapper'
  | 'silicon_cold_war'
  | 'double_speed_rd'
  | 'golden_cleanroom';

export interface MutatorSpec {
  id: MutatorId;
  code: string;
  name: string;
  tagline: string;
  description: string;
  shapeMarker: '●' | '▲' | '■' | '◆' | '★' | '✦';
  leaderboardExcluded: boolean;
  scoreMultiplier: number;
}

export const RUN_MUTATORS: Record<MutatorId, MutatorSpec> = {
  hyper_subsidy_era: {
    id: 'hyper_subsidy_era',
    code: 'HS',
    name: 'Hyper-Subsidy Era',
    tagline: '2x sovereign grants & +20% seed capital, tighter rival expansion.',
    description:
      'Public industrial grants and side-contract stipends pay 2x cash, while rival megafabs accelerate capacity expansion (+15% action cadence).',
    shapeMarker: '●',
    leaderboardExcluded: false,
    scoreMultiplier: 1.04,
  },
  solar_storm_decade: {
    id: 'solar_storm_decade',
    code: 'SS',
    name: 'Solar Storm Decade',
    tagline: 'Frequent grid & orbital radiation spikes test microgrid resilience.',
    description:
      'Elevated coronal activity trims baseline grid power headroom (-10%) and boosts brownout/solar-flare frequency while rewarding microgrids and rad-hard tech.',
    shapeMarker: '▲',
    leaderboardExcluded: false,
    scoreMultiplier: 1.12,
  },
  lean_bootstrapper: {
    id: 'lean_bootstrapper',
    code: 'LB',
    name: 'Lean Bootstrapper',
    tagline: '-28% starting cash, ultra-fast $8M SKU tape-out cadence.',
    description:
      'Launch your foundry on a shoestring seed round (-28% cash), offset by nimble $8M mask tape-outs and +12 launch press hype on custom silicon.',
    shapeMarker: '◆',
    leaderboardExcluded: false,
    scoreMultiplier: 1.14,
  },
  silicon_cold_war: {
    id: 'silicon_cold_war',
    code: 'CW',
    name: 'Silicon Cold War',
    tagline: 'Tension floor locked at 32+, lucrative 1.75x Defense contracts.',
    description:
      'Geopolitical Tension never drops below 32, keeping brinkmanship taut while paying 1.75x quarterly revenue on Trusted Foundry defense tiers.',
    shapeMarker: '■',
    leaderboardExcluded: false,
    scoreMultiplier: 1.15,
  },
  double_speed_rd: {
    id: 'double_speed_rd',
    code: 'DR',
    name: 'Double-Speed R&D',
    tagline: '2x R&D breakthrough pace & rapid 2-quarter macro boom/bust waves.',
    description:
      'Cleanroom Brain Labs generate 2x R&D points every quarter while global macro-economy demand cycles flip twice as fast.',
    shapeMarker: '★',
    leaderboardExcluded: false,
    scoreMultiplier: 1.05,
  },
  golden_cleanroom: {
    id: 'golden_cleanroom',
    code: 'GC',
    name: 'Golden Cleanroom',
    tagline: 'Forgiving particle defects (+18 Cleanroom, -38% defects) · Showcase Run.',
    description:
      'Pristine laminar airflow grants +18 Cleanroom Score and 0.62x defect density for relaxed sandbox experimentation. Excluded from competitive leaderboards.',
    shapeMarker: '✦',
    leaderboardExcluded: true,
    scoreMultiplier: 0.85,
  },
};

export const MUTATOR_LIST: MutatorSpec[] = [
  RUN_MUTATORS.hyper_subsidy_era,
  RUN_MUTATORS.solar_storm_decade,
  RUN_MUTATORS.lean_bootstrapper,
  RUN_MUTATORS.silicon_cold_war,
  RUN_MUTATORS.double_speed_rd,
  RUN_MUTATORS.golden_cleanroom,
];

export const MUTATOR_BY_CODE: Record<string, MutatorId> = Object.fromEntries(
  MUTATOR_LIST.map((m) => [m.code, m.id]),
);

export interface MutatorModifiers {
  startingCashMultiplier: number;
  grantCashMultiplier: number;
  rivalActBonus: number;
  powerSupplyMultiplier: number;
  solarHazardWeightMultiplier: number;
  skuTapeOutCostM: number;
  skuHypeBonus: number;
  tensionFloor: number;
  defenseContractMultiplier: number;
  rdSpeedMultiplier: number;
  fastMacroCycles: boolean;
  defectMultiplier: number;
  cleanroomBonus: number;
  leaderboardExcluded: boolean;
  scoreMultiplier: number;
}

export function canToggleMutators(difficulty: DifficultyId, gamesWon: number): boolean {
  return difficulty === 'cozy' || gamesWon >= 1;
}

export function areMutatorsLeaderboardEligible(mutators: readonly MutatorId[] = []): boolean {
  return !mutators.some((id) => RUN_MUTATORS[id]?.leaderboardExcluded);
}

export function getMutatorModifiers(mutators: readonly MutatorId[] = []): MutatorModifiers {
  if (!mutators || mutators.length === 0) {
    return {
      startingCashMultiplier: 1,
      grantCashMultiplier: 1,
      rivalActBonus: 0,
      powerSupplyMultiplier: 1,
      solarHazardWeightMultiplier: 1,
      skuTapeOutCostM: 18,
      skuHypeBonus: 0,
      tensionFloor: 0,
      defenseContractMultiplier: 1,
      rdSpeedMultiplier: 1,
      fastMacroCycles: false,
      defectMultiplier: 1,
      cleanroomBonus: 0,
      leaderboardExcluded: false,
      scoreMultiplier: 1,
    };
  }

  const set = new Set(mutators);
  let startingCashMultiplier = 1;
  let grantCashMultiplier = 1;
  let rivalActBonus = 0;
  let powerSupplyMultiplier = 1;
  let solarHazardWeightMultiplier = 1;
  let skuTapeOutCostM = 18;
  let skuHypeBonus = 0;
  let tensionFloor = 0;
  let defenseContractMultiplier = 1;
  let rdSpeedMultiplier = 1;
  let fastMacroCycles = false;
  let defectMultiplier = 1;
  let cleanroomBonus = 0;
  let leaderboardExcluded = false;
  let scoreMultiplier = 1;

  if (set.has('hyper_subsidy_era')) {
    startingCashMultiplier *= 1.2;
    grantCashMultiplier *= 2;
    rivalActBonus += 0.14;
    scoreMultiplier *= RUN_MUTATORS.hyper_subsidy_era.scoreMultiplier;
  }
  if (set.has('solar_storm_decade')) {
    powerSupplyMultiplier *= 0.9;
    solarHazardWeightMultiplier *= 2.3;
    scoreMultiplier *= RUN_MUTATORS.solar_storm_decade.scoreMultiplier;
  }
  if (set.has('lean_bootstrapper')) {
    startingCashMultiplier *= 0.72;
    skuTapeOutCostM = 8;
    skuHypeBonus += 12;
    scoreMultiplier *= RUN_MUTATORS.lean_bootstrapper.scoreMultiplier;
  }
  if (set.has('silicon_cold_war')) {
    tensionFloor = Math.max(tensionFloor, 32);
    defenseContractMultiplier *= 1.75;
    scoreMultiplier *= RUN_MUTATORS.silicon_cold_war.scoreMultiplier;
  }
  if (set.has('double_speed_rd')) {
    rdSpeedMultiplier *= 2;
    fastMacroCycles = true;
    scoreMultiplier *= RUN_MUTATORS.double_speed_rd.scoreMultiplier;
  }
  if (set.has('golden_cleanroom')) {
    defectMultiplier *= 0.62;
    cleanroomBonus += 18;
    leaderboardExcluded = true;
    scoreMultiplier *= RUN_MUTATORS.golden_cleanroom.scoreMultiplier;
  }

  return {
    startingCashMultiplier: Number(startingCashMultiplier.toFixed(3)),
    grantCashMultiplier,
    rivalActBonus,
    powerSupplyMultiplier,
    solarHazardWeightMultiplier,
    skuTapeOutCostM,
    skuHypeBonus,
    tensionFloor,
    defenseContractMultiplier,
    rdSpeedMultiplier,
    fastMacroCycles,
    defectMultiplier,
    cleanroomBonus,
    leaderboardExcluded,
    scoreMultiplier: Number(scoreMultiplier.toFixed(3)),
  };
}

/* ==================== RIVALRY NEMESIS TRACKER ==================== */

export const RIVAL_CEO_BY_CORP: Record<string, { ceoName: string; title: string }> = {
  formosa_foundry: { ceoName: 'Lin Wei-Chen', title: 'Chairman, Formosa Foundry' },
  kestrel_silicon: { ceoName: 'Marcus Thorne', title: 'CEO, Kestrel Silicon' },
  hana_semi: { ceoName: 'Seo Ji-Yeon', title: 'President, Hana Semi' },
  byteforge_fab: { ceoName: 'Zhao Ming', title: 'Managing Director, ByteForge Fab' },
  vanguard_litho: { ceoName: 'Dr. Hendrik Van Der Berg', title: 'Chief Opticist, Vanguard Litho' },
  nordic_minerals: { ceoName: 'Astrid Lindqvist', title: 'CEO, Nordic Minerals' },
  novacore_labs: { ceoName: 'Aria Vance', title: 'CEO, NovaCore Compute' },
  aethermind: { ceoName: 'Dr. Priya Ramanathan', title: 'Chief Scientist, AetherMind' },
  stratacloud: { ceoName: 'Elena Rostova', title: 'EVP, StrataCloud' },
  ironcrest_defense: { ceoName: 'Harlan Cole', title: 'Director, Ironcrest Defense' },
  aegis_orbital: { ceoName: 'Mateo Silva', title: 'Commander, Aegis Orbital' },
  lumen_photonics: { ceoName: 'Dr. Camille Laurent', title: 'CEO, Lumen Photonics' },
  helvetia_cryo: { ceoName: 'Dr. Lukas Meier', title: 'Director, Helvetia Cryo-Systems' },
  synapse_robotics: { ceoName: 'Kenji Takahashi', title: 'CEO, Synapse Robotics' },
  selene_foundry: { ceoName: 'Lyra Voss', title: 'Director, Selene Vacuum Foundry' },
};

export type NemesisLeader = 'player' | 'nemesis' | 'tied';
export type NemesisCounterTarget = 'tech' | 'sku' | 'empire' | 'build';

export interface NemesisPillarComparison {
  playerSharePct: number;
  nemesisSharePct: number;
  shareWinner: NemesisLeader;
  playerNode: NodeTier;
  nemesisNode: NodeTier;
  nodeWinner: NemesisLeader;
  playerHasCrown: boolean;
  nemesisHasCrown: boolean;
  crownWinner: NemesisLeader;
}

export interface NemesisSnapshot {
  corpId: string;
  corpName: string;
  ceoName: string;
  ceoTitle: string;
  playerPillarsWon: number;
  nemesisPillarsWon: number;
  overallLeader: NemesisLeader;
  leadFlipped: boolean;
  flipKind: 'overtake' | 'underdog' | 'none';
  flipQuarter: number;
  bannerHeadline: string;
  counterMoveHint: string;
  counterTarget: NemesisCounterTarget;
  pillars: NemesisPillarComparison;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

export function deriveRivalMarketSharePct(corp: MegaCorpState): number {
  const sectorScale = corp.sector === 'foundry' ? 1.0 : corp.sector === 'ai_cloud' ? 0.88 : 0.72;
  return Number(clamp((corp.marketCapM / 20.5) * sectorScale, 5, 48).toFixed(1));
}

export function evaluateNemesisSnapshot(params: {
  quarter: number;
  playerMarketShare: number;
  playerNode: NodeTier;
  playerValuationM: number;
  skus: readonly ProductSku[];
  corps: readonly MegaCorpState[];
  prevNemesis: NemesisSnapshot | null;
}): NemesisSnapshot | null {
  const candidates = params.corps.filter((c) => !c.acquiredByPlayer);
  if (candidates.length === 0) return null;

  // Prefer foundry / AI rivals closest to the player's current competitive tier
  const playerNodeOrd = NODE_ORDER.indexOf(params.playerNode);
  let bestCorp = candidates[0]!;
  let bestCloseness = Infinity;

  for (const c of candidates) {
    const share = deriveRivalMarketSharePct(c);
    const shareGap = Math.abs(share - params.playerMarketShare);
    const valGap = Math.abs(c.marketCapM - params.playerValuationM) / 45;
    const nodeGap = Math.abs(NODE_ORDER.indexOf(c.node) - playerNodeOrd) * 4;
    const sectorPenalty = c.sector === 'foundry' ? 0 : c.sector === 'ai_cloud' ? 4 : 11;
    // Slight continuity stickiness so Nemesis doesn't thrash every quarter on tiny noise
    const stickyBonus = params.prevNemesis?.corpId === c.id ? -3.5 : 0;
    const dist = shareGap + valGap + nodeGap + sectorPenalty + stickyBonus;
    if (dist < bestCloseness) {
      bestCloseness = dist;
      bestCorp = c;
    }
  }

  const ceo = RIVAL_CEO_BY_CORP[bestCorp.id] ?? {
    ceoName: 'Executive Board',
    title: bestCorp.name,
  };
  const nemesisSharePct = deriveRivalMarketSharePct(bestCorp);
  const shareWinner: NemesisLeader =
    params.playerMarketShare > nemesisSharePct + 0.4
      ? 'player'
      : nemesisSharePct > params.playerMarketShare + 0.4
        ? 'nemesis'
        : 'tied';

  const nemNodeOrd = NODE_ORDER.indexOf(bestCorp.node);
  const nodeWinner: NemesisLeader =
    playerNodeOrd > nemNodeOrd ? 'player' : nemNodeOrd > playerNodeOrd ? 'nemesis' : 'tied';

  const playerHasCrown = params.skus.some((s) => s.active && s.benchmarkCrown);
  const nemesisHasCrown = !playerHasCrown && nemNodeOrd >= 1 && bestCorp.yieldPct >= 77;
  const crownWinner: NemesisLeader =
    playerHasCrown && !nemesisHasCrown
      ? 'player'
      : nemesisHasCrown && !playerHasCrown
        ? 'nemesis'
        : 'tied';

  let playerPillarsWon = 0;
  let nemesisPillarsWon = 0;
  for (const w of [shareWinner, nodeWinner, crownWinner]) {
    if (w === 'player') playerPillarsWon++;
    else if (w === 'nemesis') nemesisPillarsWon++;
  }

  const overallLeader: NemesisLeader =
    playerPillarsWon > nemesisPillarsWon
      ? 'player'
      : nemesisPillarsWon > playerPillarsWon
        ? 'nemesis'
        : 'tied';

  const prevLeader = params.prevNemesis?.overallLeader ?? null;
  const leadFlipped =
    prevLeader !== null &&
    overallLeader !== 'tied' &&
    prevLeader !== overallLeader;
  const flipKind: NemesisSnapshot['flipKind'] = !leadFlipped
    ? 'none'
    : overallLeader === 'player'
      ? 'overtake'
      : 'underdog';

  let counterMoveHint = 'Expand cleanroom bays and hold >=80% yield to widen your moat.';
  let counterTarget: NemesisCounterTarget = 'build';
  if (nodeWinner === 'nemesis') {
    counterMoveHint = `Unlock the next lithography node beyond ${params.playerNode} to match ${ceo.ceoName}.`;
    counterTarget = 'tech';
  } else if (crownWinner !== 'player') {
    counterMoveHint = 'Tape out a cool 3D Chiplet SKU to seize the Benchmark Crown (+18% margin).';
    counterTarget = 'sku';
  } else if (shareWinner === 'nemesis') {
    counterMoveHint = `Add Litho/Packaging capacity or buy a stake in ${bestCorp.name} to close the share gap.`;
    counterTarget = 'empire';
  }

  const bannerHeadline =
    flipKind === 'overtake'
      ? `OVERTAKE! You surged past ${ceo.ceoName} (${bestCorp.name}) ${playerPillarsWon}–${nemesisPillarsWon}!`
      : flipKind === 'underdog'
        ? `UNDERDOG FLIP: ${ceo.ceoName} (${bestCorp.name}) took a ${nemesisPillarsWon}–${playerPillarsWon} lead!`
        : overallLeader === 'player'
          ? `Leading Nemesis ${ceo.ceoName} (${bestCorp.name}) ${playerPillarsWon}–${nemesisPillarsWon}`
          : overallLeader === 'nemesis'
            ? `Chasing Nemesis ${ceo.ceoName} (${bestCorp.name}) ${playerPillarsWon}–${nemesisPillarsWon}`
            : `Neck-and-Neck with ${ceo.ceoName} (${bestCorp.name}) ${playerPillarsWon}–${nemesisPillarsWon}`;

  return {
    corpId: bestCorp.id,
    corpName: bestCorp.name,
    ceoName: ceo.ceoName,
    ceoTitle: ceo.title,
    playerPillarsWon,
    nemesisPillarsWon,
    overallLeader,
    leadFlipped,
    flipKind,
    flipQuarter: leadFlipped ? params.quarter : (params.prevNemesis?.flipQuarter ?? 0),
    bannerHeadline,
    counterMoveHint,
    counterTarget,
    pillars: {
      playerSharePct: Number(params.playerMarketShare.toFixed(1)),
      nemesisSharePct,
      shareWinner,
      playerNode: params.playerNode,
      nemesisNode: bestCorp.node,
      nodeWinner,
      playerHasCrown,
      nemesisHasCrown,
      crownWinner,
    },
  };
}
