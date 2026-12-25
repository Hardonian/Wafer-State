import React, { useRef } from 'react';
import { AlertTriangle, HelpCircle, Sparkles } from 'lucide-react';
import { type EventChoiceDeltaPreview, previewEventChoiceDeltas } from '../sim/engine';
import { EVENT_BY_ID } from '../sim/events';
import type { GameState } from '../sim/types';
import { useModalAccessibility } from './useModalAccessibility';

interface EventModalProps {
  state: GameState;
  onResolve: (choiceIndex: 0 | 1 | 2) => void;
  onOpenFabipedia: (entryId: string) => void;
}

function renderPreviewChips(preview: EventChoiceDeltaPreview) {
  const chips: { text: string; tone: string }[] = [];
  if (preview.cashDeltaM !== 0) {
    chips.push({
      text: `${preview.cashDeltaM > 0 ? '+' : '-'}$${Math.abs(preview.cashDeltaM)}M Cash`,
      tone:
        preview.cashDeltaM > 0
          ? 'bg-emerald-500/20 text-emerald-200'
          : 'bg-amber-500/20 text-amber-200',
    });
  }
  if (preview.tensionDelta !== 0) {
    chips.push({
      text: `${preview.tensionDelta > 0 ? '+' : ''}${preview.tensionDelta} Tension`,
      tone:
        preview.tensionDelta < 0
          ? 'bg-emerald-500/20 text-emerald-200'
          : 'bg-rose-500/20 text-rose-200',
    });
  }
  if (preview.rdDelta !== 0) {
    chips.push({
      text: `${preview.rdDelta > 0 ? '+' : ''}${preview.rdDelta} R&D`,
      tone: 'bg-indigo-500/25 text-indigo-200',
    });
  }
  if (preview.marketShareDelta !== 0) {
    chips.push({
      text: `${preview.marketShareDelta > 0 ? '+' : ''}${preview.marketShareDelta}% Share`,
      tone:
        preview.marketShareDelta > 0
          ? 'bg-cyan-500/20 text-cyan-200'
          : 'bg-rose-500/20 text-rose-200',
    });
  }
  if (preview.auditHeatDelta !== 0) {
    chips.push({
      text: `${preview.auditHeatDelta > 0 ? '+' : ''}${preview.auditHeatDelta} Audit`,
      tone:
        preview.auditHeatDelta < 0
          ? 'bg-emerald-500/20 text-emerald-200'
          : 'bg-rose-500/20 text-rose-200',
    });
  }
  if (preview.ministerIdUsed) {
    chips.push({
      text: '-15 Leverage',
      tone: 'bg-amber-500/20 text-amber-200',
    });
  }
  return chips;
}

export const EventModal: React.FC<EventModalProps> = ({
  state,
  onResolve,
  onOpenFabipedia,
}) => {
  const resolvingRef = useRef<string | null>(null);
  const eventId = state.pendingEvent?.eventId ?? null;
  useModalAccessibility(Boolean(eventId));

  if (!state.pendingEvent) {
    resolvingRef.current = null;
    return null;
  }
  const event = EVENT_BY_ID[state.pendingEvent.eventId];
  if (!event) return null;

  const p0 = previewEventChoiceDeltas(state, event, 0);
  const p1 = previewEventChoiceDeltas(state, event, 1);
  const p2 = previewEventChoiceDeltas(state, event, 2);
  const allChoices: { preview: EventChoiceDeltaPreview; idx: 0 | 1 | 2; isLeverage: boolean }[] = [
    ...(p0 ? [{ preview: p0, idx: 0 as const, isLeverage: false }] : []),
    ...(p1 ? [{ preview: p1, idx: 1 as const, isLeverage: false }] : []),
    ...(p2 ? [{ preview: p2, idx: 2 as const, isLeverage: true }] : []),
  ];

  const badgeTone =
    event.category === 'geopolitics'
      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
      : event.category === 'hazard'
        ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
        : event.category === 'supply'
          ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
          : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200';

  const lockKey = `${state.quarter}_${event.id}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md"
    >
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
          {allChoices.map(({ preview, idx, isLeverage }) => {
            const ch = preview.choice;
            const deltas = renderPreviewChips(preview);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  if (resolvingRef.current === lockKey) return;
                  resolvingRef.current = lockKey;
                  onResolve(idx);
                }}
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
                      $0M Immediate
                    </span>
                  )}
                  {preview.isSupplyMitigated && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                      Dual-Source -40% Shock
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
