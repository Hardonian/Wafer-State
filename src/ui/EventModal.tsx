import React from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import { EVENT_BY_ID } from '../sim/events';
import type { GameState } from '../sim/types';

interface EventModalProps {
  state: GameState;
  onResolve: (choiceIndex: 0 | 1) => void;
  onOpenFabipedia: (entryId: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  state,
  onResolve,
  onOpenFabipedia,
}) => {
  if (!state.pendingEvent) return null;
  const event = EVENT_BY_ID[state.pendingEvent.eventId];
  if (!event) return null;

  const badgeTone =
    event.category === 'geopolitics'
      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
      : event.category === 'hazard'
        ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
        : event.category === 'supply'
          ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
          : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-2xl border border-cyan-400/45 bg-[#0c1526] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${badgeTone}`}
            >
              {event.category}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Quarter {state.quarter}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenFabipedia(event.fabipediaId)}
            title="Read real-world semiconductor context in Fabipedia"
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:border-cyan-400"
          >
            <HelpCircle className="h-3.5 w-3.5" /> Fabipedia
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" />
          <h2 className="text-lg font-extrabold text-white">{event.title}</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {event.description}
        </p>

        <div className="mt-4 space-y-2.5">
          {event.choices.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onResolve(idx as 0 | 1)}
              className="flex w-full flex-col rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-left transition hover:border-cyan-400 hover:bg-slate-800/95"
            >
              <div className="text-sm font-extrabold text-white">{ch.label}</div>
              <div className="mt-0.5 text-xs text-slate-300">{ch.description}</div>
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-cyan-200">
                  Now: {ch.immediateText}
                </span>
                {ch.delayedText && (
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-200">
                    Effect: {ch.delayedText}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
