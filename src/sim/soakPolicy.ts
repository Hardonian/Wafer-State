import { BUILDINGS } from './buildings';
import { getOrbitalLaunchSpec, launchOrbitalPayload, upgradeDefenseTier } from './defense_space';
import {
  advanceQuarter,
  createInitialState,
  getEffectiveBuildCostM,
  getEffectiveUpgradeCostM,
  placeBuilding,
  previewEventChoiceDeltas,
  researchTech,
  resolveEvent,
  upgradeBuilding,
} from './engine';
import { EVENT_BY_ID } from './events';
import { buyCorpStake } from './ma';
import { launchNewSku } from './skus';
import { TECH_TREE, canResearchTech } from './techTree';
import type { BuildingType, DifficultyId, GameState, RegionId } from './types';
import { CAMPAIGN_QUARTERS, GRID_COLS, GRID_ROWS } from './types';
import { PROCESS_NODES } from './yieldPhysics';

export type BotStrategy =
  | 'balanced'
  | 'yield_perfectionist'
  | 'diplomacy_defensive'
  | 'orbital_pioneer'
  | 'greedy_expansion';

function findEmptyTile(state: GameState, type: BuildingType): { x: number; y: number } | null {
  const synergies = new Set(BUILDINGS[type].adjacencySynergies);
  const isHot = type === 'litho_bay' || type === 'packaging_fab';
  let best: { x: number; y: number; score: number } | null = null;
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const tile = state.grid[y]?.[x];
      if (!tile || tile.building) continue;
      let score = -(Math.abs(x - 3.5) + Math.abs(y - 2.5)) * 0.2;
      if (
        (type === 'upw_plant' && tile.padBonus === 'aquifer') ||
        (type === 'cooling_tower' && tile.padBonus === 'geothermal_cool') ||
        (type === 'power_substation' && tile.padBonus === 'grid_trunk') ||
        ((type === 'litho_bay' || type === 'cleanroom_hepa') && tile.padBonus === 'clean_foundation')
      ) {
        score += 3.5;
      }
      let hotNeighbors = 0;
      let coolNeighbors = 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nb = state.grid[y + (dy ?? 0)]?.[x + (dx ?? 0)]?.building;
        if (!nb) continue;
        if (synergies.has(nb.type)) score += 3;
        if (nb.type === 'cooling_tower') coolNeighbors++;
        if (nb.type === 'litho_bay' || nb.type === 'packaging_fab') hotNeighbors++;
      }
      // Respect adjacent uncooled thermal bleed physics
      if (isHot && hotNeighbors > 0 && coolNeighbors === 0) {
        score -= hotNeighbors * 1.4;
      }
      if (type === 'cooling_tower' && hotNeighbors > 0) {
        score += hotNeighbors * 2.2;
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

const TECH_ORDERS: Record<BotStrategy, readonly string[]> = {
  balanced: [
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
  ],
  yield_perfectionist: [
    'ultrapure_reclaim',
    'regional_grants',
    'iso1_airflow',
    'node_14nm',
    'cryo_cooling',
    'euv_pellicles',
    'node_7nm',
    'ai_metrology',
    'dual_source_gases',
    'node_5nm',
    'chiplet_3d',
    'treaty_accord',
    'node_3nm',
    'node_2nm',
    'talent_visas',
    'node_1_4nm',
  ],
  diplomacy_defensive: [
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
    'grid_microturbine',
    'node_5nm',
    'euv_pellicles',
    'node_3nm',
    'ai_metrology',
    'node_2nm',
  ],
  orbital_pioneer: [
    'regional_grants',
    'node_14nm',
    'ultrapure_reclaim',
    'space_leo_sat',
    'iso1_airflow',
    'space_rad_hard_comms',
    'node_7nm',
    'cryo_cooling',
    'space_microgravity_crystals',
    'dual_source_gases',
    'node_5nm',
    'space_orbital_datacenter',
    'treaty_accord',
    'node_3nm',
    'euv_pellicles',
    'node_2nm',
  ],
  greedy_expansion: [
    'node_14nm',
    'node_7nm',
    'node_5nm',
    'node_3nm',
    'node_2nm',
    'regional_grants',
    'ultrapure_reclaim',
    'iso1_airflow',
    'cryo_cooling',
  ],
};

/**
 * Deterministic headless player policy across 5 distinct strategic archetypes
 * for 12,000-game Monte Carlo balance & symmetry verification.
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

  const techOrder = TECH_ORDERS[strategy];

  let safety = 0;
  while (state.status === 'playing' && safety < CAMPAIGN_QUARTERS + 5) {
    safety++;

    // 1. Resolve pending event (respecting 3rd conditional Leverage choice when unlocked!)
    if (state.pendingEvent) {
      const ev = EVENT_BY_ID[state.pendingEvent.eventId];
      if (ev) {
        const p2 = previewEventChoiceDeltas(state, ev, 2);
        let pick: 0 | 1 | 2 = 0;
        if (p2 && strategy !== 'greedy_expansion' && state.cashM + p2.cashDeltaM >= 18) {
          pick = 2;
        } else if (strategy === 'greedy_expansion') {
          const c0 = ev.choices[0];
          const c1 = ev.choices[1];
          pick = (c1.immediate.cashM ?? 0) > (c0.immediate.cashM ?? 0) ? 1 : 0;
        } else {
          const c0 = ev.choices[0];
          const c1 = ev.choices[1];
          const c0Cost = Math.abs(Math.min(0, c0.immediate.cashM ?? 0));
          if (state.cashM < c0Cost + 22 && (c1.immediate.cashM ?? 0) >= 0) {
            pick = 1;
          } else if (state.tension > 62 && (c1.immediate.tension ?? 0) < (c0.immediate.tension ?? 0)) {
            pick = 1;
          } else {
            pick = 0;
          }
        }
        state = resolveEvent(state, pick).state;
        if (state.status !== 'playing') break;
      }
    }

    // 2. Research available tech along archetype priority
    for (const tid of techOrder) {
      if (canResearchTech(tid, state.unlockedTechs, state.rdPoints).ok) {
        state = researchTech(state, tid).state;
      }
    }
    if (strategy !== 'diplomacy_defensive') {
      for (const t of TECH_TREE) {
        if (t.branch === 'frontier') continue;
        if (strategy !== 'orbital_pioneer' && t.branch === 'space') continue;
        if (strategy === 'greedy_expansion' && t.branch === 'geo' && t.id !== 'regional_grants') continue;
        if (canResearchTech(t.id, state.unlockedTechs, state.rdPoints).ok) {
          state = researchTech(state, t.id).state;
        }
      }
    }

    // 2b. Archetype special domain actions (Orbital launches, Defense clearance, SKU/M&A expansion)
    if (strategy === 'orbital_pioneer') {
      const orb = getOrbitalLaunchSpec(state);
      if (
        orb.windowOpen &&
        (orb.canLaunchCore || state.orbitalLaunches === 0) &&
        state.cashM >= orb.costM + 42 &&
        (!orb.canLaunchCore || state.yieldBreakdown.yieldPct >= 72.5)
      ) {
        const lRes = launchOrbitalPayload(state);
        if (lRes.ok) {
          state = lRes.state;
          if (state.status !== 'playing') break;
        }
      }
    } else if (
      strategy === 'diplomacy_defensive' &&
      state.defenseTier === 0 &&
      state.quarter >= 6 &&
      state.cashM >= 145 &&
      state.tension <= 48
    ) {
      const dRes = upgradeDefenseTier(state);
      if (dRes.ok) state = dRes.state;
    } else if (strategy === 'greedy_expansion') {
      if (state.skus.length === 1 && state.quarter >= 8 && state.cashM >= 120) {
        const skuRes = launchNewSku(state, {
          computeClass: 'datacenter_gpu',
          msrpMultiplier: 1.12,
        });
        if (skuRes.ok) state = skuRes.state;
      } else if (state.quarter >= 18 && state.cashM >= 360) {
        const targetCorp = state.corps.find((c) => !c.acquiredByPlayer && c.playerStakePct === 0);
        if (targetCorp) {
          const maRes = buyCorpStake(state, targetCorp.id, 15);
          if (maRes.ok) state = maRes.state;
        }
      }
    }

    // 3. Build / upgrade actions (up to 3 actions per quarter)
    const powerMargin = strategy === 'yield_perfectionist' ? 1.18 : 1.13;
    const upwMargin = strategy === 'yield_perfectionist' ? 1.18 : 1.13;
    const coolMargin = strategy === 'yield_perfectionist' ? 1.2 : 1.15;

    for (let action = 0; action < 3; action++) {
      const r = state.resources;
      const spec = PROCESS_NODES[state.activeNode];
      const prevCash = state.cashM;

      if (r.powerSupplyMW < r.powerDemandMW * powerMargin) {
        state = tryBuild(state, 'power_substation', 12);
      } else if (r.upwSupplyML < r.upwDemandML * upwMargin) {
        state = tryBuild(state, 'upw_plant', 12);
      } else if (r.coolingCapacity < r.thermalLoad * coolMargin) {
        state = tryBuild(state, 'cooling_tower', 12);
      } else if (
        state.tension >= (strategy === 'diplomacy_defensive' ? 34 : 56) &&
        countBuildings(state, 'trade_embassy') < (strategy === 'diplomacy_defensive' ? 3 : 2)
      ) {
        state = tryBuild(state, 'trade_embassy', 18);
      } else if (
        r.cleanroomScore < spec.targetCleanroom &&
        (strategy !== 'greedy_expansion' || countBuildings(state, 'cleanroom_hepa') < 1)
      ) {
        state = tryBuild(state, 'cleanroom_hepa', 22);
      } else if (r.packagingCapacity < r.packagingDemand * 1.06) {
        state = tryBuild(state, 'packaging_fab', 22);
      } else if (
        countBuildings(state, 'metrology_lab') < (strategy === 'yield_perfectionist' ? 3 : 2) &&
        strategy !== 'greedy_expansion'
      ) {
        state = tryBuild(state, 'metrology_lab', 25);
      } else if (
        countBuildings(state, 'rd_lab') <
        (strategy === 'diplomacy_defensive' ? 2 : 3)
      ) {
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
