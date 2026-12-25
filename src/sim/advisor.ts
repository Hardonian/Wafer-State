import { BUILDINGS } from './buildings';
import { TECH_TREE, canResearchTech } from './techTree';
import type { AdvisorTip, BuildingType, GameState } from './types';
import { GRID_COLS, GRID_ROWS } from './types';
import { PROCESS_NODES } from './yieldPhysics';

function findBestBuildSpot(state: GameState, targetType: BuildingType): { x: number; y: number } | null {
  const synergies = new Set(BUILDINGS[targetType].adjacencySynergies);
  let best: { x: number; y: number; score: number } | null = null;

  for (let y = 0; y < GRID_ROWS; y++) {
    const row = state.grid[y];
    if (!row) continue;
    for (let x = 0; x < GRID_COLS; x++) {
      const tile = row[x];
      if (!tile || tile.building) continue;
      let score = 0;
      // Prefer near center of campus
      score -= (Math.abs(x - 3.5) + Math.abs(y - 2.5)) * 0.3;
      // Check orthogonal neighbors for synergy
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dy] of dirs) {
        const nx = x + (dx ?? 0);
        const ny = y + (dy ?? 0);
        const nb = state.grid[ny]?.[nx]?.building;
        if (nb && synergies.has(nb.type)) score += 4;
      }
      if (targetType === 'upw_plant' && tile.padBonus === 'aquifer') score += 5;
      if (targetType === 'cooling_tower' && tile.padBonus === 'geothermal_cool') score += 5;
      if (targetType === 'power_substation' && tile.padBonus === 'grid_trunk') score += 5;
      if (
        (targetType === 'litho_bay' || targetType === 'cleanroom_hepa') &&
        tile.padBonus === 'clean_foundation'
      ) {
        score += 5;
      }

      if (!best || score > best.score) {
        best = { x, y, score };
      }
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

function findFirstBuildingSpot(state: GameState, targetType?: BuildingType): { x: number; y: number } {
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const b = state.grid[y]?.[x]?.building;
      if (b && (!targetType || b.type === targetType)) return { x, y };
    }
  }
  return { x: 2, y: 2 };
}

/**
 * Chief Yield Officer ("Dr. Maya Lin") — warm, plain-English advisor that diagnoses
 * live bottlenecks and guides Turn-1 players without jargon overload.
 */
export function getAdvisorTip(state: GameState): AdvisorTip {
  const r = state.resources;
  const y = state.yieldBreakdown;
  const spec = PROCESS_NODES[state.activeNode];

  // Critical: Tension near embargo
  if (state.tension >= 75) {
    const spot = findBestBuildSpot(state, 'trade_embassy');
    return {
      id: 'tension_critical',
      severity: 'critical',
      title: 'Embargo Warning! Tension is dangerously high',
      message: `Geopolitical Tension is at ${Math.round(state.tension)}/100. At 100, global export bans shut down your campus. Build a Trade Bridge or research Peace & Chips Pact immediately.`,
      actionHint: 'Build a Supply & Treaty Hub ("Trade Bridge") or unlock Geopolitics tech.',
      fabipediaId: 'bldg_trade_embassy',
      focusTile: spot ?? findFirstBuildingSpot(state, 'trade_embassy'),
      directAction: spot ? 'equip_build' : 'open_tech',
      recommendedBuild: spot ? { type: 'trade_embassy', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Critical: Power deficit
  if (r.powerSupplyMW < r.powerDemandMW) {
    const spot = findBestBuildSpot(state, 'power_substation');
    return {
      id: 'power_deficit',
      severity: 'critical',
      title: 'Power Shortage — Voltage Sags Hurting Wafers',
      message: `Your campus needs ${Math.round(r.powerDemandMW)} MW but only produces ${Math.round(r.powerSupplyMW)} MW. Even tiny flicker sags ruin wafers mid-exposure.`,
      actionHint: 'Place a Grid Substation ("Power Heart") to restore clean voltage.',
      fabipediaId: 'bldg_power_substation',
      focusTile: spot ?? findFirstBuildingSpot(state, 'power_substation'),
      directAction: 'equip_build',
      recommendedBuild: spot ? { type: 'power_substation', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Critical: UPW water deficit
  if (r.upwSupplyML < r.upwDemandML) {
    const spot = findBestBuildSpot(state, 'upw_plant');
    return {
      id: 'upw_deficit',
      severity: 'critical',
      title: 'Ultra-Pure Water Running Dry',
      message: `Wafers need ${Math.round(r.upwDemandML)} ML/day of spotless rinse water, but you only supply ${Math.round(r.upwSupplyML)} ML/day. Mineral residue spikes defects!`,
      actionHint: 'Add a UPW Purification Plant ("Chip Spa") or research Closed-Loop Reclaim.',
      fabipediaId: 'bldg_upw_plant',
      focusTile: spot ?? findFirstBuildingSpot(state, 'upw_plant'),
      directAction: 'equip_build',
      recommendedBuild: spot ? { type: 'upw_plant', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Turn-1 warm onboarding guidance before the player places their first building (when utilities are healthy)
  if (state.quarter === 1 && state.buildingsConstructed === 0) {
    const spot =
      findBestBuildSpot(state, 'cleanroom_hepa') ?? { x: 4, y: 2 };
    return {
      id: 'turn1_welcome',
      severity: 'opportunity',
      title: 'First Move: Place a Dust Zapper beside your Laser Printer',
      message:
        'Welcome, Chief! Your starter Laser Printer is humming, and adding an ISO-1 Cleanroom Core ("Dust Zapper") right next to it scrubs airborne dust for an instant yield jump.',
      actionHint: 'Click the pulsing emerald tile to place a Dust Zapper, then tap Next Quarter!',
      fabipediaId: 'bldg_cleanroom_hepa',
      focusTile: spot,
      directAction: 'equip_build',
      recommendedBuild: {
        type: 'cleanroom_hepa',
        x: spot.x,
        y: spot.y,
      },
    };
  }

  // Critical: Thermal overload
  if (r.coolingCapacity < r.thermalLoad) {
    const spot = findBestBuildSpot(state, 'cooling_tower');
    return {
      id: 'thermal_overload',
      severity: 'warning',
      title: 'Too Hot! Lasers Drifting Out of Focus',
      message: `Thermal load (${Math.round(r.thermalLoad)}) exceeds cooling (${Math.round(r.coolingCapacity)}). Microscopic heat expansion blurs nanometer circuits and tanks yield.`,
      actionHint: 'Build a Cryo-Thermal Chiller ("Mega Fan") next to your Laser Printer.',
      fabipediaId: 'bldg_cooling_tower',
      focusTile: spot ?? findFirstBuildingSpot(state, 'cooling_tower'),
      directAction: 'equip_build',
      recommendedBuild: spot ? { type: 'cooling_tower', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Warning: Packaging bottleneck
  if (r.packagingCapacity < r.packagingDemand * 0.92) {
    const spot = findBestBuildSpot(state, 'packaging_fab');
    return {
      id: 'packaging_bottleneck',
      severity: 'warning',
      title: 'Good Chips Waiting at the Loading Dock',
      message: `Your fabs produce more good silicon dies than your Lego Stackers can package (${Math.round(r.packagingCapacity)} / ${Math.round(r.packagingDemand)}). You are leaving revenue on the table!`,
      actionHint: 'Build or upgrade a 3D Packaging Line ("Lego Stacker").',
      fabipediaId: 'bldg_packaging_fab',
      focusTile: spot ?? findFirstBuildingSpot(state, 'packaging_fab'),
      directAction: 'equip_build',
      recommendedBuild: spot ? { type: 'packaging_fab', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Opportunity: Affordable tech waiting
  const affordableTech = TECH_TREE.find(
    (t) => canResearchTech(t.id, state.unlockedTechs, state.rdPoints).ok,
  );
  if (affordableTech) {
    return {
      id: `tech_ready_${affordableTech.id}`,
      severity: 'opportunity',
      title: `Breakthrough Ready: ${affordableTech.name}`,
      message: `You have ${Math.floor(state.rdPoints)} R&D banked! Unlock "${affordableTech.name}" (${affordableTech.nickname}) to ${affordableTech.summary.toLowerCase()}`,
      actionHint: 'Open the Tech Tree to claim your next scientific breakthrough.',
      fabipediaId: affordableTech.fabipediaId,
      focusTile: findFirstBuildingSpot(state, 'rd_lab'),
      directAction: 'open_tech',
    };
  }

  // Warning: Cleanroom below node target
  if (r.cleanroomScore < spec.targetCleanroom - 4) {
    const spot = findBestBuildSpot(state, 'cleanroom_hepa');
    return {
      id: 'cleanroom_low',
      severity: 'warning',
      title: `${state.activeNode} Needs Cleaner Air`,
      message: `Your cleanroom score (${Math.round(r.cleanroomScore)}) is below ${state.activeNode}'s target (${spec.targetCleanroom}). Even one dust speck is a boulder at nanometer scale.`,
      actionHint: 'Add an ISO-1 Cleanroom Core ("Dust Zapper") or Microscope Clinic.',
      fabipediaId: 'tech_cleanroom_iso',
      focusTile: spot ?? findFirstBuildingSpot(state, 'litho_bay'),
      directAction: 'equip_build',
      recommendedBuild: spot ? { type: 'cleanroom_hepa', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Opportunity: Push to victory node or expand wafer lines
  if (!spec.victoryEligible) {
    const spot = findBestBuildSpot(state, 'rd_lab');
    return {
      id: 'push_rd',
      severity: 'info',
      title: `Road to 2nm: Currently on ${state.activeNode} (${y.yieldPct.toFixed(0)}% Yield)`,
      message:
        'Your utilities are balanced and wafers are shipping smoothly. Grow R&D with Brain Labs and expand Laser Printers to reach 2nm at >=75% yield & >=35% market share.',
      actionHint: 'Scale R&D Centers ("Brain Labs") or upgrade existing Lithography Bays.',
      fabipediaId: 'tech_murphy_yield',
      focusTile: spot ?? findFirstBuildingSpot(state, 'rd_lab'),
      directAction: spot ? 'equip_build' : 'open_sku',
      recommendedBuild: spot ? { type: 'rd_lab', x: spot.x, y: spot.y } : undefined,
    };
  }

  // Already on 2nm / 1.4nm — coach toward final victory threshold
  return {
    id: 'final_stretch',
    severity: 'opportunity',
    title: `Final Stretch on ${state.activeNode}!`,
    message: `Yield is ${y.yieldPct.toFixed(1)}% (need 75%+) and Market Share is ${state.marketShare.toFixed(1)}% (need 35%+). Keep cooling & water topped off and expand production to clinch Silicon Hegemony!`,
    actionHint: 'Boost Microscope Clinics for yield or add another Laser Printer + Lego Stacker.',
    fabipediaId: 'region_foundry_econ',
    focusTile: findFirstBuildingSpot(state, 'litho_bay'),
    directAction: 'open_sku',
  };
}

export interface GuidedStepStatus {
  stepNumber: 1 | 2 | 3 | 4;
  label: string;
  progressText: string;
  done: boolean;
  ctaTarget: 'build' | 'tech' | 'sku' | 'empire';
  fabipediaId: string;
}

/**
 * shapez-inspired zero-wall-of-text progressive disclosure guide for Quarters 1-3:
 * Reveals 1 crisp actionable objective at a time without blocking Veteran players.
 */
export function getGuidedOnboardingStep(state: GameState): GuidedStepStatus {
  // Skip beginner Turn-1 onboarding pill when playing advanced late-era Acts (Acts II-V with pre-unlocked tech trees)
  if (state.unlockedTechs.length >= 4) {
    return {
      stepNumber: 4,
      label: 'Full Grand Strategy active — follow Scenario Objectives & Frontier Tech!',
      progressText: 'Ready',
      done: true,
      ctaTarget: 'empire',
      fabipediaId: 'm7_brinkmanship_thresholds',
    };
  }
  if (state.buildingsConstructed === 0) {
    return {
      stepNumber: 1,
      label: 'Place 1 Dust Zapper on the pulsing emerald pad, then click Next Quarter',
      progressText: '0/1 Built',
      done: false,
      ctaTarget: 'build',
      fabipediaId: 'bldg_cleanroom_hepa',
    };
  }
  if (state.unlockedTechs.length === 0) {
    return {
      stepNumber: 2,
      label: 'Open Tech Tree (T) and unlock your first breakthrough (14nm or Subsidies)',
      progressText: `${Math.floor(state.rdPoints)}/22 R&D`,
      done: false,
      ctaTarget: 'tech',
      fabipediaId: 'tech_finfet_gaa',
    };
  }
  if (state.skus.length <= 1) {
    return {
      stepNumber: 3,
      label: 'Open Empire → Silicon & SKUs to tape out your first custom GPU or CPU (-$18M)',
      progressText: '0/1 Custom SKU',
      done: false,
      ctaTarget: 'sku',
      fabipediaId: 'm7_thermal_throttling',
    };
  }
  return {
    stepNumber: 4,
    label: 'Full Grand Strategy active — monitor World Wire, Brinkmanship & Race to 2nm/Orbit!',
    progressText: 'Ready',
    done: true,
    ctaTarget: 'empire',
    fabipediaId: 'm7_brinkmanship_thresholds',
  };
}
