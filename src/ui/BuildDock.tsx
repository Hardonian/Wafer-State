import React, { useMemo } from 'react';
import { FastForward, HelpCircle, Play, Radar, SkipForward, Sparkles } from 'lucide-react';
import { BUILDING_LIST } from '../sim/buildings';
import { computeEndQuarterForecast, getEffectiveBuildCostM } from '../sim/engine';
import type { BuildingType, GameState } from '../sim/types';

interface BuildDockProps {
  state: GameState;
  selectedTool: BuildingType;
  recommendedType?: BuildingType;
  onSelectTool: (type: BuildingType) => void;
  onOpenFabipedia: (entryId: string) => void;
  onNextQuarter: () => void;
  onAdvance4: () => void;
  onAutoStep: () => void;
}

export const BuildDock: React.FC<BuildDockProps> = ({
  state,
  selectedTool,
  recommendedType,
  onSelectTool,
  onOpenFabipedia,
  onNextQuarter,
  onAdvance4,
  onAutoStep,
}) => {
  const blocked =
    state.status !== 'playing' ||
    Boolean(state.pendingEvent) ||
    Boolean(state.pendingStoryBeatId);

  const forecast = useMemo(() => computeEndQuarterForecast(state), [state]);
  const roundedCashDelta = Math.round(forecast.projectedCashDeltaM);
  const roundedEndingCash = Math.round(forecast.projectedEndingCashM);

  const radarTone =
    forecast.crisisSeverity === 'danger'
      ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
      : forecast.crisisSeverity === 'warning'
        ? 'border-amber-400/55 bg-amber-500/20 text-amber-200'
        : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';

  return (
    <footer className="glass-panel z-30 flex flex-col gap-1.5 border-t border-cyan-400/20 px-2.5 py-1.5 sm:px-3.5">
      {/* Pre-Commit End-Quarter Forecast Strip (Cash Δ, MW / ML/day / W Headroom, Yield %, Crisis Radar & Next-Payoff Telegraph) */}
      <div
        aria-label="End-Quarter Forecast Strip"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-800/80 pb-1 font-mono text-[10px]"
      >
        <span className="shrink-0 font-sans text-[9.5px] font-extrabold uppercase tracking-wider text-cyan-300">
          Next Q{state.quarter + 1} Forecast:
        </span>

        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 font-bold tabular-nums ${
            roundedCashDelta >= 0
              ? 'border-emerald-400/35 bg-emerald-950/40 text-emerald-300'
              : 'border-rose-400/45 bg-rose-950/45 text-rose-300'
          }`}
        >
          Cash {roundedCashDelta >= 0 ? '+' : '-'}$
          {Math.abs(roundedCashDelta)}M → $
          {roundedEndingCash}M
        </span>

        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 tabular-nums ${
            forecast.powerHeadroomMW >= 0
              ? 'border-slate-700/80 bg-slate-900/75 text-amber-200'
              : 'border-rose-500/60 bg-rose-950/55 font-bold text-rose-200'
          }`}
        >
          Pwr {forecast.powerHeadroomMW >= 0 ? '+' : ''}
          {Math.round(forecast.powerHeadroomMW)} MW
        </span>

        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 tabular-nums ${
            forecast.upwHeadroomML >= 0
              ? 'border-slate-700/80 bg-slate-900/75 text-cyan-200'
              : 'border-rose-500/60 bg-rose-950/55 font-bold text-rose-200'
          }`}
        >
          UPW {forecast.upwHeadroomML >= 0 ? '+' : ''}
          {Math.round(forecast.upwHeadroomML)} ML/day
        </span>

        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 tabular-nums ${
            forecast.thermalHeadroom >= 0
              ? 'border-slate-700/80 bg-slate-900/75 text-sky-200'
              : 'border-amber-500/60 bg-amber-950/55 font-bold text-amber-200'
          }`}
        >
          Therm {forecast.thermalHeadroom >= 0 ? '+' : ''}
          {Math.round(forecast.thermalHeadroom)} W
        </span>

        <span className="shrink-0 rounded border border-slate-700/80 bg-slate-900/75 px-1.5 py-0.5 text-emerald-300 tabular-nums">
          Yield {forecast.projectedYieldPct.toFixed(1)}%
        </span>

        <span className={`flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-sans text-[10px] font-bold ${radarTone}`}>
          <Radar className="h-3 w-3" />
          {forecast.crisisRadarLabel}
        </span>

        <span className="ml-auto hidden shrink-0 items-center gap-1 rounded border border-violet-400/35 bg-violet-950/35 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-violet-200 md:flex">
          <Sparkles className="h-3 w-3 text-violet-300" />
          {forecast.nextPayoffLabel} · <span className="text-cyan-200">{forecast.microDecisionLabel}</span>
        </span>
      </div>

      {/* Building Palette + Turn Controls */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {/* Scrollable Building Palette */}
        <div className="flex flex-1 items-stretch gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {BUILDING_LIST.map((b, idx) => {
            const cost = getEffectiveBuildCostM(state, b.type);
            const active = selectedTool === b.type;
            const unaffordable = state.cashM < cost;
            const isRecommended = recommendedType === b.type;
            const hotkey = idx < 9 ? String(idx + 1) : '0';

            return (
              <div
                key={b.type}
                role="button"
                tabIndex={0}
                onClick={() => onSelectTool(b.type)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTool(b.type);
                  }
                }}
                className={`relative flex min-h-[52px] min-w-[112px] shrink-0 cursor-pointer flex-col justify-between rounded-xl border px-2.5 py-1.5 text-left transition select-none ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                    : isRecommended
                      ? 'border-emerald-400/75 bg-emerald-500/15'
                      : 'border-slate-700/75 bg-slate-900/80 hover:border-slate-500'
                } ${unaffordable ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: b.color }}
                    />
                    <span className="truncate text-[11px] font-extrabold text-white">
                      {b.nickname}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenFabipedia(b.fabipediaId);
                    }}
                    title={`Learn about ${b.name}`}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                  >
                    <HelpCircle className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-1 font-mono text-[10px]">
                  <span className="truncate text-[9.5px] text-slate-400">{b.name.split(' ')[0]}</span>
                  <span className={unaffordable ? 'font-bold text-rose-400' : 'font-bold text-amber-300'}>
                    ${cost}M
                  </span>
                </div>
                <span className="pointer-events-none absolute -top-1.5 right-1.5 hidden rounded bg-slate-950/90 px-1 font-mono text-[8.5px] text-slate-400 sm:inline">
                  {hotkey}
                </span>
              </div>
            );
          })}
        </div>

        {/* Turn Controls (+1 / +4 / Auto-Step-Until-Alert) */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={blocked}
            onClick={onAutoStep}
            title="Auto-step up to 8 quarters, pausing on Event, Crisis Radar, Tech Ready, or Bottleneck"
            className="flex min-h-[46px] items-center justify-center gap-1 rounded-xl border border-violet-400/45 bg-violet-950/60 px-2.5 text-xs font-bold text-violet-200 transition hover:border-violet-300 disabled:opacity-40"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Auto</span>
          </button>

          <button
            type="button"
            disabled={blocked}
            onClick={onAdvance4}
            title="Simulate up to 4 quarters (pauses on events)"
            className="flex min-h-[46px] items-center justify-center gap-1 rounded-xl border border-slate-600/80 bg-slate-900/90 px-2.5 text-xs font-bold text-slate-200 transition hover:border-cyan-400 disabled:opacity-40"
          >
            <FastForward className="h-3.5 w-3.5" />
            +4Q
          </button>

          <button
            type="button"
            disabled={blocked}
            onClick={onNextQuarter}
            title="Advance 1 Quarter (Shortcut: Space)"
            className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-600 to-sky-600 px-4 text-xs font-extrabold text-white shadow-[0_0_22px_rgba(34,211,238,0.28)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-40 sm:flex-none sm:px-5 sm:text-sm"
          >
            Next Quarter
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      </div>
    </footer>
  );
};
