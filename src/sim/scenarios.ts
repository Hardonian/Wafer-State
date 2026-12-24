import {
  type CampaignScenarioSpec,
  SCENARIO_BY_ID,
} from '../data/campaigns';
import { computeCampaignScore } from './achievements';
import type { GameState } from './types';
import { NODE_ORDER } from './yieldPhysics';

export type MedalTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface ScenarioEvaluation {
  scenario: CampaignScenarioSpec | null;
  completed: boolean;
  expired: boolean;
  medal: MedalTier;
  score: number;
  checks: { label: string; met: boolean; current: string }[];
}

export function evaluateScenarioProgress(state: GameState): ScenarioEvaluation {
  const scenario = state.scenarioId ? SCENARIO_BY_ID[state.scenarioId] ?? null : null;
  const score = computeCampaignScore(state);

  if (!scenario) {
    return {
      scenario: null,
      completed: state.status === 'won' || state.status === 'won_space' || state.status === 'won_takeover',
      expired: state.status === 'lost_timeout',
      medal: 'none',
      score,
      checks: [],
    };
  }

  const g = scenario.goal;
  const checks: { label: string; met: boolean; current: string }[] = [];

  if (g.minNodeOrder !== undefined) {
    const curOrd = NODE_ORDER.indexOf(state.activeNode);
    const targetName = NODE_ORDER[g.minNodeOrder] ?? '2nm';
    checks.push({
      label: `Process Node ≤ ${targetName}`,
      met: curOrd >= g.minNodeOrder,
      current: state.activeNode,
    });
  }
  if (g.minYieldPct !== undefined) {
    checks.push({
      label: `Wafer Yield ≥ ${g.minYieldPct}%`,
      met: state.yieldBreakdown.yieldPct >= g.minYieldPct,
      current: `${state.yieldBreakdown.yieldPct.toFixed(1)}%`,
    });
  }
  if (g.minMarketShare !== undefined) {
    checks.push({
      label: `Market Share ≥ ${g.minMarketShare}%`,
      met: state.marketShare >= g.minMarketShare,
      current: `${state.marketShare.toFixed(1)}%`,
    });
  }
  if (g.minSkusLaunched !== undefined) {
    checks.push({
      label: `SKUs Launched ≥ ${g.minSkusLaunched}`,
      met: state.skus.length >= g.minSkusLaunched,
      current: `${state.skus.length}`,
    });
  }
  if (g.maxTension !== undefined) {
    checks.push({
      label: `Tension ≤ ${g.maxTension}`,
      met: state.tension <= g.maxTension,
      current: `${Math.round(state.tension)}`,
    });
  }
  if (g.maxAuditHeat !== undefined) {
    checks.push({
      label: `Audit Heat ≤ ${g.maxAuditHeat}`,
      met: state.auditHeat <= g.maxAuditHeat,
      current: `${Math.round(state.auditHeat)}`,
    });
  }
  if (g.minDefenseTier !== undefined) {
    checks.push({
      label: `Trusted Foundry Tier ≥ ${g.minDefenseTier}`,
      met: state.defenseTier >= g.minDefenseTier,
      current: `Tier ${state.defenseTier}`,
    });
  }
  if (g.minFabipediaUnlocked !== undefined) {
    checks.push({
      label: `Fabipedia Discovered ≥ ${g.minFabipediaUnlocked}`,
      met: state.unlockedFabipedia.length >= g.minFabipediaUnlocked,
      current: `${state.unlockedFabipedia.length}`,
    });
  }

  const allMet =
    (checks.length > 0 && checks.every((c) => c.met)) ||
    state.status === 'won' ||
    state.status === 'won_space' ||
    state.status === 'won_takeover';

  const expired = !allMet && state.quarter > scenario.quartersLimit;

  let medal: MedalTier = 'none';
  if (allMet) {
    if (score >= scenario.medals.goldScore) medal = 'gold';
    else if (score >= scenario.medals.silverScore) medal = 'silver';
    else medal = 'bronze';
  }

  return {
    scenario,
    completed: allMet,
    expired,
    medal,
    score,
    checks,
  };
}
