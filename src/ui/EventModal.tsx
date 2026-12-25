import React from 'react';
import { AlertTriangle, HelpCircle, Sparkles } from 'lucide-react';
import { EVENT_BY_ID, getConditionalEventChoice } from '../sim/events';
import type { EventChoice, GameState } from '../sim/types';

interface EventModalProps {
  state: GameState;
  onResolve: (choiceIndex: 0 | 1 | 2) => void;
  onOpenFabipedia: (entryId: string) => void;
}

function renderDeltaChips(ch: EventChoice) {
  const chips: { text: string; tone: string }[] = [];
  const imm = ch.immediate;
  if (imm.cashM) {
    chips.push({
      text: `${imm.cashM > 0 ? '+' : '-'}$${Math.abs(imm.cashM)}M Cash`,
      tone: imm.cashM > 0 ? 'bg-emerald-500/20 text-emerald-200' : 'bg-amber-500/20 text-amber-200',
    });
  }
  if (imm.tension) {
    chips.push({
      text: `${imm.tension > 0 ? '+' : ''}${imm.tension} Tension`,
      tone: imm.tension < 0 ? 'bg-emerald-500/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200',
    });
  }
  if (imm.rd) {
    chips.push({
      text: `+${imm.rd} R&D`,
      tone: 'bg-indigo-500/25 text-indigo-200',
    });
  }
  if (imm.marketShare) {
    chips.push({
      text: `${imm.marketShare > 0 ? '+' : ''}${imm.marketShare}% Share`,
      tone: imm.marketShare > 0 ? 'bg-cyan-500/20 text-cyan-200' : 'bg-rose-500/20 text-rose-200',
    });
  }
  if (imm.auditHeat) {
    chips.push({
      text: `${imm.auditHeat > 0 ? '+' : ''}${imm.auditHeat} Audit`,
      tone: imm.auditHeat < 0 ? 'bg-emerald-500/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200',
    });
  }
  return chips;
}

export const EventModal: React.FC<EventModalProps> = ({
  state,
  onResolve,
  onOpenFabipedia,
}) => {
  if (!state.pendingEvent) return null;
  const event = EVENT_BY_ID[state.pendingEvent.eventId];
  if (!event) return null;

  const leverageChoice = getConditionalEventChoice(event, state);
  const allChoices: { choice: EventChoice; idx: 0 | 1 | 2; isLeverage: boolean }[] = [
    { choice: event.choices[0], idx: 0, isLeverage: false },
    { choice: event.choices[1], idx: 1, isLeverage: false },
    ...(leverageChoice ? [{ choice: leverageChoice, idx: 2 as const, isLeverage: true }] : []),
  ];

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
              SitRep · Q{state.quarter} · Tension {Math.round(state.tension)}/100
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
          {allChoices.map(({ choice: ch, idx, isLeverage }) => {
            const deltas = renderDeltaChips(ch);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onResolve(idx)}
                className={`flex w-full flex-col rounded-xl border p-3.5 text-left transition ${
                  isLeverage
                    ? 'border-emerald-400/70 bg-emerald-950/45 shadow-[0_0_20px_rgba(16,185,129,0.16)] hover:bg-emerald-950/70'
                    : 'border-slate-700 bg-slate-900/90 hover:border-cyan-400 hover:bg-slate-800/95'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-white">{ch.label}</span>
                  {ch.conditionBadge && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 font-mono text-[9.5px] font-extrabold text-emerald-300">
                      <Sparkles className="h-3 w-3" /> {ch.conditionBadge}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-slate-300">{ch.description}</div>
                <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
                  {deltas.length > 0 ? (
                    deltas.map((d) => (
                      <span key={d.text} className={`rounded px-2 py-0.5 font-bold ${d.tone}`}>
                        {d.text}
                      </span>
                    ))
                  ) : (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      $0 Immediate
                    </span>
                  )}
                  {ch.delayedText && (
                    <span className="rounded bg-slate-800/90 px-2 py-0.5 text-amber-200">
                      Delayed: {ch.delayedText}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
