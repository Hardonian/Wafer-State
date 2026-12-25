import React, { useRef } from 'react';
import { HelpCircle, Radio } from 'lucide-react';
import { previewStoryBeatChoiceDeltas } from '../sim/engine';
import { STORY_BEAT_BY_ID } from '../sim/storyBeats';
import type { GameState } from '../sim/types';
import { useModalAccessibility } from './useModalAccessibility';

interface StoryBeatModalProps {
  state: GameState;
  onResolve: (choiceIndex: 0 | 1) => void;
  onOpenFabipedia: (entryId: string) => void;
}

export const StoryBeatModal: React.FC<StoryBeatModalProps> = ({
  state,
  onResolve,
  onOpenFabipedia,
}) => {
  const resolvingRef = useRef<string | null>(null);
  useModalAccessibility(Boolean(state.pendingStoryBeatId));

  if (!state.pendingStoryBeatId) {
    resolvingRef.current = null;
    return null;
  }
  const beat = STORY_BEAT_BY_ID[state.pendingStoryBeatId];
  if (!beat) return null;

  const lockKey = `${state.quarter}_${beat.id}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={beat.transmissionTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 backdrop-blur-md"
    >
      <div className="w-full max-w-lg rounded-2xl border border-violet-400/50 bg-[#0b1326] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full border border-violet-400/50 bg-violet-500/20 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-violet-200">
              <Radio className="h-3 w-3 animate-pulse" /> Story Transmission · Q{state.quarter}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenFabipedia(beat.fabipediaId)}
            title="Read science & industry context in Fabipedia"
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:border-cyan-400"
          >
            <HelpCircle className="h-3.5 w-3.5" /> Fabipedia
          </button>
        </div>

        {/* Speaker Header */}
        <div className="mt-3.5 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/75 p-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold text-white shadow-lg"
            style={{ backgroundColor: beat.speakerColor }}
          >
            {beat.speakerInitials}
          </div>
          <div>
            <div className="text-sm font-extrabold text-white">{beat.speakerName}</div>
            <div className="text-[11px] font-semibold text-cyan-300">{beat.speakerRole}</div>
          </div>
        </div>

        <h2 className="mt-3.5 text-lg font-extrabold text-white">{beat.transmissionTitle}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-200 sm:text-sm">“{beat.body}”</p>

        <div className="mt-4 space-y-2.5">
          {([0, 1] as const).map((idx) => {
            const preview = previewStoryBeatChoiceDeltas(state, beat, idx);
            if (!preview) return null;
            const ch = preview.choice;
            const chips: string[] = [];
            if (preview.cashDeltaM !== 0) {
              chips.push(`${preview.cashDeltaM > 0 ? '+' : '-'}$${Math.abs(preview.cashDeltaM)}M Cash`);
            }
            if (preview.rdDelta !== 0) {
              chips.push(`${preview.rdDelta > 0 ? '+' : ''}${preview.rdDelta} R&D`);
            }
            if (preview.tensionDelta !== 0) {
              chips.push(`${preview.tensionDelta > 0 ? '+' : ''}${preview.tensionDelta} Tension`);
            }
            if (preview.marketShareDelta !== 0) {
              chips.push(`${preview.marketShareDelta > 0 ? '+' : ''}${preview.marketShareDelta}% Share`);
            }
            if (preview.auditHeatDelta !== 0) {
              chips.push(`${preview.auditHeatDelta > 0 ? '+' : ''}${preview.auditHeatDelta} Audit`);
            }
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  if (resolvingRef.current === lockKey) return;
                  resolvingRef.current = lockKey;
                  onResolve(idx);
                }}
                className="flex w-full flex-col rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-left transition hover:border-violet-400 hover:bg-slate-800/95"
              >
                <span className="text-sm font-extrabold text-white">{ch.label}</span>
                <span className="mt-0.5 text-xs text-slate-300">{ch.description}</span>
                <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10.5px] font-bold">
                  {chips.length > 0 ? (
                    chips.map((c) => (
                      <span key={c} className="rounded-md bg-violet-500/20 px-2 py-0.5 text-violet-200">
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-md bg-violet-500/20 px-2 py-0.5 text-violet-200">
                      {ch.effectText}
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
