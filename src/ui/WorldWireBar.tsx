import React, { useState } from 'react';
import { HelpCircle, Newspaper, Radar, TrendingDown, TrendingUp, X } from 'lucide-react';
import { MACRO_PHASES, type MacroEconomyState } from '../sim/macro';
import type { WorldWireItem } from '../sim/rivalAI';
import type { UpcomingCrisisTelegraph } from '../sim/types';

interface WorldWireBarProps {
  macro: MacroEconomyState;
  worldWire: readonly WorldWireItem[];
  upcomingCrisis: UpcomingCrisisTelegraph | null;
  onOpenFabipedia: (entryId: string) => void;
  onOpenEmpire: () => void;
}

export const WorldWireBar: React.FC<WorldWireBarProps> = ({
  macro,
  worldWire,
  upcomingCrisis,
  onOpenFabipedia,
  onOpenEmpire,
}) => {
  const [selectedItem, setSelectedItem] = useState<WorldWireItem | null>(null);
  const curSpec = MACRO_PHASES[macro.phase];
  const nextSpec = MACRO_PHASES[macro.forecastNextPhase];
  const isGlut = macro.phase === 'inventory_glut';

  return (
    <>
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/90 px-3 py-1 text-[11px] backdrop-blur-md">
        {/* Macro Cycle + Quarter-Ahead Forecast Band */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenFabipedia(curSpec.fabipediaId)}
            title={`Macro Cycle: ${curSpec.summary}`}
            className={`flex items-center gap-1 rounded-full border px-2 py-0.5 font-bold ${
              isGlut
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
            }`}
          >
            {isGlut ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
            <span>{curSpec.name}</span>
            <span className="font-mono text-[10px] opacity-80">
              ({macro.interestRatePct.toFixed(1)}% rate)
            </span>
          </button>

          <span className="hidden font-mono text-[10px] text-slate-400 md:inline">
            Forecast: <strong className="text-slate-200">{nextSpec.nickname}</strong> (
            {macro.forecastConfidencePct}% conf)
          </span>

          {/* Mindustry-inspired Early-Warning Crisis Radar Telegraph */}
          {upcomingCrisis && (
            <span
              title={`Incoming in ${upcomingCrisis.etaQuarters} quarter: ${upcomingCrisis.counterHint}`}
              className="flex items-center gap-1 rounded-full border border-rose-400/60 bg-rose-950/70 px-2 py-0.5 font-mono text-[10px] font-extrabold text-rose-200 animate-pulse"
            >
              <Radar className="h-3 w-3 text-rose-300" />
              Radar: {upcomingCrisis.title.split(' ').slice(0, 3).join(' ')} ({upcomingCrisis.etaQuarters}q)
            </span>
          )}
        </div>

        {/* Top 2-3 High-Signal World Wire Rival Headlines */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="hidden shrink-0 items-center gap-1 font-bold uppercase tracking-wider text-[10px] text-slate-400 sm:flex">
            <Newspaper className="h-3 w-3 text-cyan-300" /> Wire:
          </span>
          {worldWire.length === 0 ? (
            <span className="truncate text-slate-400">
              {macro.headline}
            </span>
          ) : (
            worldWire.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedItem(item)}
                className={`shrink-0 rounded-md border px-2 py-0.5 text-left text-[10.5px] font-semibold transition hover:brightness-125 ${
                  item.severity === 'danger'
                    ? 'border-rose-500/45 bg-rose-950/60 text-rose-200'
                    : item.severity === 'warning'
                      ? 'border-amber-500/45 bg-amber-950/50 text-amber-200'
                      : item.severity === 'opportunity'
                        ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200'
                }`}
              >
                {item.headline}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Click-to-Inspect Rival Intel Popover */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/45 bg-[#0c1526] p-4 shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                  {selectedItem.corpName} · {selectedItem.doctrine}
                </span>
                <h3 className="mt-1 text-base font-extrabold text-white">
                  {selectedItem.headline}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close Rival Intel"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">{selectedItem.detail}</p>
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/40 p-2.5 text-xs text-emerald-100">
              {selectedItem.coachReaction}
            </div>
            <div className="rounded-lg bg-slate-900/80 px-3 py-2 text-[11px] text-amber-200">
              <strong>Suggested Counter-Move:</strong> {selectedItem.counterMoveHint}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = selectedItem.fabipediaId;
                  setSelectedItem(null);
                  onOpenFabipedia(id);
                }}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 py-2 text-xs font-bold text-cyan-200"
              >
                <HelpCircle className="h-3.5 w-3.5" /> Read Fabipedia
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  onOpenEmpire();
                }}
                className="flex-1 rounded-lg border border-amber-400/50 bg-amber-600/75 py-2 text-xs font-bold text-white"
              >
                Open Empire Deck
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
