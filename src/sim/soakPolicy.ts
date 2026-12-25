import { BUILDINGS } from './buildings';
import {
  advanceQuarter,
  createInitialState,
  getEffectiveBuildCostM,
  getEffectiveUpgradeCostM,
  placeBuilding,
  researchTech,
  resolveEvent,
  upgradeBuilding,
} from './engine';
import { EVENT_BY_ID } from './events';
import { TECH_TREE, canResearchTech } from './techTree';
import type { BuildingType, DifficultyId, GameState, RegionId } from './types';
import { CAMPAIGN_QUARTERS, GRID_COLS, GRID_ROWS } from './types';
import { PROCESS_NODES } from './yieldPhysics';

export type BotStrategy = 'balanced' | 'greedy_expansion' | 'diplomacy_defensive';

function findEmptyTile(state: GameState, type: BuildingType): { x: number; y: number } | null {
  const synergies = new Set(BUILDINGS[type].adjacencySynergies);
  let best: { x: number; y: number; score: number } | null = null;
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const tile = state.grid[y]?.[x];
      if (!tile || tile.building) continue;
      let score = -(Math.abs(x - 3.5) + Math.abs(y - 2.5)) * 0.2;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nb = state.grid[y + (dy ?? 0)]?.[x + (dx ?? 0)]?.building;
        if (nb && synergies.has(nb.type)) score += 3;
      }
      if (!best || score > best.score) best = { x, y, score };
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

function countBuildings(state: GameState, type: BuildingType): number {
  let n = 0;
  for (const row of state.grid) {
    for (const t of row) {
      if (t.building?.type === type) n++;
    }
  }
  return n;
}

function tryBuild(state: GameState, type: BuildingType, reserveM = 28): GameState {
  const cost = getEffectiveBuildCostM(state, type);
  if (state.cashM - cost < reserveM) return state;
  const spot = findEmptyTile(state, type);
  if (!spot) return state;
  const res = placeBuilding(state, spot.x, spot.y, type);
  return res.ok ? res.state : state;
}

function tryUpgradeAny(state: GameState, types: BuildingType[], reserveM = 35): GameState {
  for (const type of types) {
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const b = state.grid[y]?.[x]?.building;
        if (b && b.type === type && b.level < 3) {
          const cost = getEffectiveUpgradeCostM(state, b);
          if (state.cashM - cost >= reserveM) {
            const res = upgradeBuilding(state, x, y);
            if (res.ok) return res.state;
          }
        }
      }
    }
  }
  return state;
}

/**
 * Deterministic headless player policy for Monte Carlo balance verification.
 */
export function runHeadlessCampaign(options: {
  regionId: RegionId;
  difficulty?: DifficultyId;
  seed: number;
  strategy?: BotStrategy;
}): GameState {
  const strategy = options.strategy ?? 'balanced';
  let state = createInitialState({
    regionId: options.regionId,
    difficulty: options.difficulty ?? 'standard',
    seed: options.seed,
  });

  // Priority research order tailored to winning 2nm >=75% yield & >=35% share
  const balancedTechOrder = [
    'regional_grants',
    'node_14nm',
    'ultrapure_reclaim',
    'iso1_airflow',
    'node_7nm',
    'dual_source_gases',
    'cryo_cooling',
    'node_5nm',
    'euv_pellicles',
    'treaty_accord',
    'node_3nm',
    'ai_metrology',
    'chiplet_3d',
    'node_2nm',
    'talent_visas',
    'sovereign_alliance',
    'grid_microturbine',
    'node_1_4nm',
  ];

  const greedyTechOrder = [
    'node_14nm',
    'node_7nm',
    'node_5nm',
    'node_3nm',
    'node_2nm',
    'regional_grants',
    'ultrapure_reclaim',
    'iso1_airflow',
    'cryo_cooling',
  ];

  const diplomacyTechOrder = [
    'regional_grants',
    'dual_source_gases',
    'treaty_accord',
    'ultrapure_reclaim',
    'iso1_airflow',
    'node_14nm',
    'node_7nm',
    'cryo_cooling',
    'talent_visas',
    'sovereign_alliance',
    'node_5nm',
    'euv_pellicles',
    'node_3nm',
    'ai_metrology',
    'node_2nm',
  ];

  const techOrder =
    strategy === 'greedy_expansion'
      ? greedyTechOrder
      : strategy === 'diplomacy_defensive'
        ? diplomacyTechOrder
        : balancedTechOrder;

  let safety = 0;
  while (state.status === 'playing' && safety < CAMPAIGN_QUARTERS + 5) {
    safety++;

    // 1. Resolve pending event
    if (state.pendingEvent) {
      const ev = EVENT_BY_ID[state.pendingEvent.eventId];
      if (ev) {
        const c0 = ev.choices[0];
        const c1 = ev.choices[1];
        let pick: 0 | 1 = 0;
        if (strategy === 'greedy_expansion') {
          // Greedy likes cash & market share even if tension rises
          pick = (c1.immediate.cashM ?? 0) > (c0.immediate.cashM ?? 0) ? 1 : 0;
        } else {
          // Balanced pays to avoid tension spikes & long defect penalties if cash allows
          const c0Cost = Math.abs(Math.min(0, c0.immediate.cashM ?? 0));
          if (state.cashM < c0Cost + 22 && (c1.immediate.cashM ?? 0) >= 0) {
            pick = 1;
          } else if (state.tension > 65 && (c1.immediate.tension ?? 0) < (c0.immediate.tension ?? 0)) {
            pick = 1;
          } else {
            pick = 0;
          }
        }
        state = resolveEvent(state, pick).state;
        if (state.status !== 'playing') break;
      }
    }

    // 2. Research available tech
    for (const tid of techOrder) {
      if (canResearchTech(tid, state.unlockedTechs, state.rdPoints).ok) {
        state = researchTech(state, tid).state;
      }
    }
    if (strategy !== 'diplomacy_defensive') {
      for (const t of TECH_TREE) {
        if (t.branch === 'frontier') continue;
        if (canResearchTech(t.id, state.unlockedTechs, state.rdPoints).ok) {
          state = researchTech(state, t.id).state;
        }
      }
    }

    // 3. Build / upgrade actions (up to 3 actions per quarter)
    for (let action = 0; action < 3; action++) {
      const r = state.resources;
      const spec = PROCESS_NODES[state.activeNode];
      const prevCash = state.cashM;

      if (r.powerSupplyMW < r.powerDemandMW * 1.12) {
        state = tryBuild(state, 'power_substation', 12);
      } else if (r.upwSupplyML < r.upwDemandML * 1.12) {
        state = tryBuild(state, 'upw_plant', 12);
      } else if (r.coolingCapacity < r.thermalLoad * 1.14) {
        state = tryBuild(state, 'cooling_tower', 12);
      } else if (
        (state.tension >= (strategy === 'diplomacy_defensive' ? 35 : 58)) &&
        countBuildings(state, 'trade_embassy') < (strategy === 'diplomacy_defensive' ? 3 : 2)
      ) {
        state = tryBuild(state, 'trade_embassy', 18);
      } else if (r.cleanroomScore < spec.targetCleanroom && strategy !== 'greedy_expansion') {
        state = tryBuild(state, 'cleanroom_hepa', 22);
      } else if (r.packagingCapacity < r.packagingDemand * 1.05) {
        state = tryBuild(state, 'packaging_fab', 22);
      } else if (countBuildings(state, 'metrology_lab') < 2 && strategy !== 'greedy_expansion') {
        state = tryBuild(state, 'metrology_lab', 25);
      } else if (countBuildings(state, 'rd_lab') < (strategy === 'diplomacy_defensive' ? 2 : 3)) {
        state = tryBuild(state, 'rd_lab', 28);
      } else if (
        countBuildings(state, 'litho_bay') < (strategy === 'diplomacy_defensive' ? 3 : 4) &&
        r.powerSupplyMW > r.powerDemandMW + 16 &&
        r.upwSupplyML > r.upwDemandML + 10
      ) {
        state = tryBuild(state, 'litho_bay', 32);
      } else if (countBuildings(state, 'talent_campus') < 2 && strategy !== 'greedy_expansion') {
        state = tryBuild(state, 'talent_campus', 35);
      } else {
        state = tryUpgradeAny(
          state,
          ['litho_bay', 'packaging_fab', 'rd_lab', 'cooling_tower', 'upw_plant', 'cleanroom_hepa', 'metrology_lab'],
          40,
        );
      }

      if (state.cashM === prevCash) break;
    }

    // 4. Advance quarter
    state = advanceQuarter(state);
  }

  return state;
}
