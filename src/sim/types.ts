import type { CampaignOrScenarioId } from '../data/campaigns';
import type { CharacterProfile } from './characters';
import type { ChronicleSnapshot } from './chronicle';
import type { SideContract } from './contracts';
import type { CorpDeal, IncomingTakeoverBid, MegaCorpState } from './corps';
import type { DefenseTier } from './defense_space';
import type {
  DiegeticRewardCue,
  QuarterTallySnapshot,
  StreakState,
} from './gamification';
import type { LogisticsState } from './logistics';
import type { MacroEconomyState } from './macro';
import type { CustomModPack } from './mods';
import type { MutatorId, NemesisSnapshot } from './mutators';
import type { WorldWireItem } from './rivalAI';
import type { ScientistProfile } from './scientists';
import type { ProductSku } from './skus';
import type { MaterialChannelState } from './supplyChain';

export const GRID_COLS = 8;
export const GRID_ROWS = 6;
export const CAMPAIGN_QUARTERS = 40;

export type RegionId =
  | 'pacific-island'
  | 'desert-subsidy'
  | 'northern-hydro'
  | 'atlantic-corridor'
  | 'alpine-quantum'
  | 'lunar-ridge';

export type DifficultyId = 'cozy' | 'standard' | 'mogul';

export type NodeTier =
  | '28nm'
  | '14nm'
  | '7nm'
  | '5nm'
  | '3nm'
  | '2nm'
  | '1.4nm'
  | '1.0nm'
  | '0.7nm';

export type BuildingType =
  | 'litho_bay'
  | 'upw_plant'
  | 'cooling_tower'
  | 'packaging_fab'
  | 'rd_lab'
  | 'talent_campus'
  | 'cleanroom_hepa'
  | 'metrology_lab'
  | 'power_substation'
  | 'trade_embassy';

export type TechBranch = 'litho' | 'physics' | 'geo' | 'space' | 'frontier';

export type TileHealth = 'optimal' | 'strained' | 'critical';

export interface BuildingInstance {
  id: string;
  type: BuildingType;
  level: 1 | 2 | 3;
  x: number;
  y: number;
  builtQuarter: number;
  health: TileHealth;
  adjacencyBonus: number;
  investedCostM?: number;
}

export interface GridTile {
  x: number;
  y: number;
  padBonus: 'none' | 'geothermal_cool' | 'aquifer' | 'grid_trunk' | 'clean_foundation';
  building: BuildingInstance | null;
}

export interface ResourceSnapshot {
  powerSupplyMW: number;
  powerDemandMW: number;
  upwSupplyML: number;
  upwDemandML: number;
  coolingCapacity: number;
  thermalLoad: number;
  packagingCapacity: number;
  packagingDemand: number;
  cleanroomScore: number; // 0-100 (higher is cleaner; 90+ ~ ISO-1)
  metrologyCoverage: number; // 0-1.5
  talentSkill: number; // 0-100
  waferStarts: number; // thousand wafers/quarter equivalent
  goodWafers: number;
  shippedUnits: number;
  rdPerQuarter: number;
  revenueM: number;
  upkeepM: number;
  netCashM: number;
  tensionDelta: number;
  marketShareDelta: number;
}

export interface YieldFactorDetail {
  id: string;
  label: string;
  nickname: string;
  status: 'good' | 'warn' | 'critical';
  multiplier: number; // 1.0 = neutral, <1 reduces defects (good), >1 increases defects (bad)
  summary: string;
}

export interface YieldBreakdown {
  yieldPct: number; // 0-100
  effectiveDefectDensity: number; // defects / cm^2
  dieAreaCm2: number;
  baseDefectDensity: number;
  maturityBonus: number;
  factors: YieldFactorDetail[];
}

export interface ActiveEffect {
  id: string;
  sourceEventId: string;
  label: string;
  remainingQuarters: number;
  delayQuarters: number; // >0 means pending delayed trigger
  modifiers: EffectModifiers;
}

export interface EffectModifiers {
  cashPerQuarterM?: number;
  instantCashM?: number;
  rdMultiplier?: number;
  powerSupplyMultiplier?: number;
  upwSupplyMultiplier?: number;
  coolingMultiplier?: number;
  defectMultiplier?: number;
  tensionPerQuarter?: number;
  instantTension?: number;
  marketShareDelta?: number;
  buildCostMultiplier?: number;
  revenueMultiplier?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  immediateText: string;
  delayedText?: string;
  conditionBadge?: string;
  immediate: {
    cashM?: number;
    rd?: number;
    tension?: number;
    marketShare?: number;
    auditHeat?: number;
  };
  ongoing?: {
    label: string;
    durationQuarters: number;
    delayQuarters?: number;
    modifiers: EffectModifiers;
  };
}

export interface UpcomingCrisisTelegraph {
  eventId: string;
  title: string;
  category: GameEvent['category'];
  etaQuarters: number;
  counterHint: string;
}

export interface GameEvent {
  id: string;
  title: string;
  category: 'hazard' | 'geopolitics' | 'supply' | 'market';
  fabipediaId: string;
  minQuarter: number;
  description: string;
  regionWeights: Partial<Record<RegionId, number>>;
  choices: [EventChoice, EventChoice];
}

export interface PendingEvent {
  eventId: string;
  quarter: number;
}

export interface HistoryPoint {
  quarter: number;
  cashM: number;
  yieldPct: number;
  tension: number;
  marketShare: number;
  rdPoints: number;
  activeNode: NodeTier;
}

export interface VisualCue {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'positive' | 'warning' | 'danger' | 'info';
  quarter: number;
}

export interface QuarterSummary {
  quarter: number;
  revenueM: number;
  upkeepM: number;
  netCashM: number;
  yieldPct: number;
  marketShare: number;
  tension: number;
  rdEarned: number;
  headline: string;
  eventTriggered?: string;
  newlyUnlockedFabipedia: string[];
}

export type GameStatus =
  | 'playing'
  | 'won'
  | 'won_space'
  | 'won_takeover'
  | 'lost_bankrupt'
  | 'lost_embargo'
  | 'lost_timeout';

export interface AdvisorTip {
  id: string;
  severity: 'info' | 'opportunity' | 'warning' | 'critical';
  title: string;
  message: string;
  actionHint?: string;
  fabipediaId?: string;
  focusTile?: {
    x: number;
    y: number;
  };
  directAction?: 'equip_build' | 'open_tech' | 'open_sku' | 'open_empire';
  recommendedBuild?: {
    type: BuildingType;
    x: number;
    y: number;
  };
}

export interface GameState {
  seed: number;
  seedCode: string;
  rngState: number;
  regionId: RegionId;
  difficulty: DifficultyId;
  challengeMode: 'standard_campaign' | 'daily_challenge' | 'ironman_embargo';
  dailyDateKey?: string;
  endlessMode: boolean;
  quarter: number;
  status: GameStatus;

  cashM: number;
  lowestCashM: number;
  rdPoints: number;
  tension: number; // 0..100
  marketShare: number; // 0..100

  activeNode: NodeTier;
  unlockedNodes: NodeTier[];
  nodeQuartersOnCurrent: number;
  unlockedTechs: string[];

  grid: GridTile[][]; // [y][x]
  nextBuildingSeq: number;

  activeEffects: ActiveEffect[];
  pendingEvent: PendingEvent | null;
  eventHistory: string[];
  quartersSinceLastEvent: number;

  resources: ResourceSnapshot;
  yieldBreakdown: YieldBreakdown;
  history: HistoryPoint[];
  lastSummary: QuarterSummary;
  visualCues: VisualCue[];

  unlockedFabipedia: string[];
  recentFabipediaUnlocks: string[];
  unlockedAchievements: string[];
  recentAchievements: string[];

  totalRevenueM: number;
  peakYieldPct: number;
  peakMarketShare: number;
  buildingsConstructed: number;

  // Milestone 3: Living Mega-Corps, Espionage, M&A, Defense & Space Era
  corps: MegaCorpState[];
  corpDeals: CorpDeal[];
  incomingTakeoverBid: IncomingTakeoverBid | null;
  suspicion: number; // 0..100 espionage heat
  honeytrapQuarters: number;
  opsExecuted: number;
  defenseTier: DefenseTier;
  orbitalLaunches: number;
  orbitalCoreLaunches: number;
  launchWindowCountdown: number; // 0 = open window
  activeWeather: 'clear' | 'typhoon' | 'quake' | 'brownout';

  // Milestone 4: People, Scientists, SKUs, Supply Chain, Logistics & Backroom
  characters: CharacterProfile[];
  scientists: ScientistProfile[];
  skus: ProductSku[];
  supplyChain: MaterialChannelState[];
  supplyBottlenecks: string[];
  logistics: LogisticsState;
  auditHeat: number; // 0..100 backroom audit exposure
  nonPoachQuarters: number;

  // Milestone 5: Autonomous Rival AI, Macro-Economy, 3-Act Campaign, Chronicle & Mods
  macro: MacroEconomyState;
  worldWire: WorldWireItem[];
  rivalPriceWarDelta: number;
  scenarioId?: CampaignOrScenarioId;
  quartersLimit: number;
  chronicle: ChronicleSnapshot[];
  activeModPack?: CustomModPack | null;

  // Milestone 7: REA Crisis Radar, Bridge Credit & Kernel Perf Telemetry
  upcomingCrisis: UpcomingCrisisTelegraph | null;
  bridgeLoanTaken: boolean;
  bridgeLoanQuartersLeft: number;
  lastTickMs: number;

  // Milestone 9: Expansion Packs & Branching Narrative Story Beats
  enabledExpansions: string[];
  storyFlags: string[];
  seenStoryBeatIds: string[];
  pendingStoryBeatId: string | null;

  // Milestone 10 Red-Team Exploit Guards (per-quarter / cooldown tracking)
  opsThisQuarter?: number;
  backroomCooldowns?: Record<string, number>;
  supplierSwitchesThisQuarter?: number;
  leaderboardDisqualified?: boolean;

  // Milestone 9 Gamification Overhaul: Streaks, Quarter Tally, Contracts, Mutators & Nemesis
  streaks?: StreakState;
  lastQuarterTally?: QuarterTallySnapshot | null;
  lastRewardCue?: DiegeticRewardCue | null;
  rewardCueSeq?: number;
  sideContracts?: SideContract[];
  contractsCompleted?: number;
  lastContractEraOffered?: number;
  activeMutators?: MutatorId[];
  nemesis?: NemesisSnapshot | null;
}
