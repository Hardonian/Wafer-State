import React from 'react';
import { CheckCircle2, Circle, HelpCircle, RotateCcw } from 'lucide-react';
import { VICTORY_TARGET } from '../sim/balance';
import { evaluateScenarioProgress } from '../sim/scenarios';
import type { GameState } from '../sim/types';
import { CAMPAIGN_QUARTERS } from '../sim/types';
import { Sparkline } from './Sparkline';

interface TelemetrySidebarProps {
  state: GameState;
  open: boolean;
  onOpenFabipedia: (entryId: string) => void;
  onNewGame: () => void;
}

export const TelemetrySidebar: React.FC<TelemetrySidebarProps> = ({
  state,
  open,
  onOpenFabipedia,
  onNewGame,
}) => {
  if (!open) return null;

  const r = state.resources;
  const y = state.yieldBreakdown;
  const nodeDone = (VICTORY_TARGET.requiredNodes as readonly string[]).includes(state.activeNode);
  const yieldDone = y.yieldPct >= VICTORY_TARGET.minYieldPct;
  const shareDone = state.marketShare >= VICTORY_TARGET.minMarketShare;
  const scenProg = state.scenarioId ? evaluateScenarioProgress(state) : null;

  const yieldSeries = state.history.map((h) => h.yieldPct);
  const cashSeries = state.history.map((h) => h.cashM);
  const tensionSeries = state.history.map((h) => h.tension);

  return (
    <aside className="glass-panel absolute bottom-0 right-0 top-0 z-20 flex w-[276px] max-w-[85vw] flex-col gap-2.5 overflow-y-auto border-l border-cyan-400/20 p-3 shadow-2xl lg:static lg:shadow-none">
      {/* Victory / Scenario Target Card */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/75 p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span className="truncate">
            {state.endlessMode
              ? 'Endless Sandbox'
              : scenProg?.scenario
                ? scenProg.scenario.title
                : 'Victory Goals'}
          </span>
          <span className="shrink-0 font-mono text-cyan-300">
            {state.endlessMode
              ? `Q${state.quarter}`
              : `${Math.max(0, (state.quartersLimit ?? CAMPAIGN_QUARTERS) - state.quarter + 1)} qtrs left`}
          </span>
        </div>
        <div className="space-y-1 text-xs">
          {scenProg?.scenario ? (
            <>
              {scenProg.checks.map((chk) => (
                <div key={chk.label} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate text-slate-200">
                    {chk.met ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    )}
                    <span className="truncate">{chk.label}</span>
                  </span>
                  <span
                    className={`shrink-0 font-mono font-bold ${
                      chk.met ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {chk.current}
                  </span>
                </div>
              ))}
              <div className="mt-1 flex items-center justify-between border-t border-slate-800 pt-1 font-mono text-[10px] text-slate-400">
                <span>Score: {scenProg.score}</span>
                <span className="text-amber-300">Gold ≥ {scenProg.scenario.medals.goldScore}</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-200">
                  {nodeDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  Node ≤ 2nm
                </span>
                <span className={`font-mono font-bold ${nodeDone ? 'text-emerald-300' : 'text-violet-300'}`}>
                  {state.activeNode}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-200">
                  {yieldDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  Yield ≥ 75%
                </span>
                <span className={`font-mono font-bold ${yieldDone ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {y.yieldPct.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-200">
                  {shareDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  Share ≥ 35%
                </span>
                <span className={`font-mono font-bold ${shareDone ? 'text-emerald-300' : 'text-cyan-300'}`}>
                  {state.marketShare.toFixed(1)}%
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Live Yield Physics Breakdown */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/75 p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Murphy–Poisson Physics
          </span>
          <button
            type="button"
            onClick={() => onOpenFabipedia('tech_murphy_yield')}
            title="Learn Murphy-Poisson Yield Math"
            className="flex items-center gap-0.5 text-[10px] font-semibold text-cyan-300 hover:underline"
          >
            <HelpCircle className="h-3 w-3" /> Why?
          </button>
        </div>
        <div className="mb-2 flex items-center justify-between rounded-lg bg-slate-950/65 px-2 py-1 font-mono text-[10px]">
          <span className="text-slate-400">D_eff: {y.effectiveDefectDensity}/cm²</span>
          <span className="text-emerald-300">Ramp +{y.maturityBonus}%</span>
        </div>
        <div className="space-y-1">
          {y.factors.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between gap-2 rounded-md bg-slate-950/55 px-2 py-1 text-[10.5px]"
              title={f.summary}
            >
              <span className="truncate text-slate-200">{f.nickname}</span>
              <span
                className={`shrink-0 font-mono font-bold ${
                  f.status === 'good'
                    ? 'text-emerald-300'
                    : f.status === 'warn'
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                {f.multiplier.toFixed(2)}×
              </span>
            </div>
          ))}
        </div>

        {/* Utility + Financials mini grid */}
        <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
          <div className="rounded-md bg-slate-950/60 px-2 py-1">
            <div className="text-[9px] text-slate-400">Packaging</div>
            <div
              className={
                r.packagingCapacity >= r.packagingDemand ? 'font-bold text-emerald-300' : 'font-bold text-amber-300'
              }
            >
              {Math.round(r.packagingCapacity)}/{Math.round(r.packagingDemand)}
            </div>
          </div>
          <div className="rounded-md bg-slate-950/60 px-2 py-1">
            <div className="text-[9px] text-slate-400">Cleanroom</div>
            <div className="font-bold text-teal-300">{Math.round(r.cleanroomScore)} pts</div>
          </div>
          <div className="rounded-md bg-slate-950/60 px-2 py-1">
            <div className="text-[9px] text-slate-400">Rev / Qtr</div>
            <div className="font-bold text-emerald-300">${Math.round(r.revenueM)}M</div>
          </div>
          <div className="rounded-md bg-slate-950/60 px-2 py-1">
            <div className="text-[9px] text-slate-400">Upkeep / Qtr</div>
            <div className="font-bold text-rose-300">${Math.round(r.upkeepM)}M</div>
          </div>
        </div>
      </div>

      {/* Active Ongoing / Delayed Event Effects */}
      {state.activeEffects.length > 0 && (
        <div className="rounded-xl border border-amber-400/35 bg-amber-950/25 p-2.5">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Active Modifiers
          </div>
          <div className="space-y-1">
            {state.activeEffects.map((eff) => (
              <div
                key={eff.id}
                className="flex items-center justify-between rounded bg-slate-950/60 px-2 py-1 text-[10px]"
              >
                <span className="truncate text-slate-200">{eff.label}</span>
                <span className="shrink-0 font-mono text-amber-300">
                  {eff.delayQuarters > 0
                    ? `in ${eff.delayQuarters}q`
                    : `${eff.remainingQuarters}q`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sparkline History */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/75 p-2.5">
        <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span>Yield %</span>
          <span className="font-mono text-emerald-300">{y.yieldPct.toFixed(1)}%</span>
        </div>
        <Sparkline data={yieldSeries} color="#34d399" min={15} max={100} height={36} />

        <div className="mb-1 mt-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span>Cash ($M)</span>
          <span className="font-mono text-amber-300">${Math.round(state.cashM)}M</span>
        </div>
        <Sparkline data={cashSeries} color="#fbbf24" height={36} />

        <div className="mb-1 mt-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span>Tension</span>
          <span className="font-mono text-rose-400">{Math.round(state.tension)}</span>
        </div>
        <Sparkline data={tensionSeries} color="#fb7185" min={0} max={100} height={36} />
      </div>

      {/* Latest Quarter Summary + Seed */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/75 p-2.5 text-[11px]">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Last Report
          </span>
          <button
            type="button"
            onClick={onNewGame}
            className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-cyan-400"
          >
            <RotateCcw className="h-2.5 w-2.5" /> New
          </button>
        </div>
        <p className="leading-snug text-slate-200">{state.lastSummary.headline}</p>
        <div className="mt-1.5 font-mono text-[10px] text-slate-400">
          Seed: <span className="text-cyan-300">{state.seedCode}</span>
        </div>
      </div>
    </aside>
  );
};
