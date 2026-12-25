import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Swords } from 'lucide-react';
import type {
  NemesisCounterTarget,
  NemesisLeader,
  NemesisSnapshot,
} from '../sim/mutators';

interface NemesisBannerProps {
  nemesis: NemesisSnapshot | null;
  colorblindMode: boolean;
  onCounterAction: (target: NemesisCounterTarget) => void;
}

function pillarClass(winner: NemesisLeader): string {
  if (winner === 'player') return 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200';
  if (winner === 'nemesis') return 'border-rose-400/50 bg-rose-500/15 text-rose-200';
  return 'border-slate-700 bg-slate-900 text-slate-300';
}

function pillarGlyph(winner: NemesisLeader, colorblind: boolean): string {
  if (!colorblind) return '';
  if (winner === 'player') return '● ';
  if (winner === 'nemesis') return '■ ';
  return '▲ ';
}

export const NemesisBanner: React.FC<NemesisBannerProps> = ({
  nemesis,
  colorblindMode,
  onCounterAction,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!nemesis) return null;

  const isFlip = nemesis.leadFlipped;
  const isOvertake = nemesis.flipKind === 'overtake';
  const isUnderdog = nemesis.flipKind === 'underdog';

  const borderStyle = isOvertake
    ? 'border-emerald-400/70 bg-emerald-950/75 text-emerald-100'
    : isUnderdog
      ? 'border-amber-400/70 bg-amber-950/75 text-amber-100'
      : 'border-slate-700/80 bg-slate-900/85 text-slate-200';

  const ctaLabel =
    nemesis.counterTarget === 'tech'
      ? 'Shrink Node'
      : nemesis.counterTarget === 'sku'
        ? 'Seize Crown'
        : nemesis.counterTarget === 'empire'
          ? 'Counter in M&A'
          : 'Scale Bays';

  return (
    <div
      role="region"
      aria-label="Rivalry Nemesis Tracker"
      className={`z-20 border-b px-2.5 py-1 text-[11px] backdrop-blur-md sm:px-3.5 ${borderStyle}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Swords className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
            NEMESIS
          </span>
          <span className="truncate font-bold text-white">{nemesis.bannerHeadline}</span>
        </div>

        {/* 3 Head-to-Head Pillar Badges */}
        <div className="flex flex-wrap items-center gap-1">
          <span
            title={`Market Share: You ${nemesis.pillars.playerSharePct}% vs ${nemesis.corpName} ${nemesis.pillars.nemesisSharePct}%`}
            className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${pillarClass(
              nemesis.pillars.shareWinner,
            )}`}
          >
            {pillarGlyph(nemesis.pillars.shareWinner, colorblindMode)}
            Share {nemesis.pillars.playerSharePct}%/{nemesis.pillars.nemesisSharePct}%
          </span>

          <span
            title={`Leading Process Node: You ${nemesis.pillars.playerNode} vs ${nemesis.pillars.nemesisNode}`}
            className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${pillarClass(
              nemesis.pillars.nodeWinner,
            )}`}
          >
            {pillarGlyph(nemesis.pillars.nodeWinner, colorblindMode)}
            Node {nemesis.pillars.playerNode}/{nemesis.pillars.nemesisNode}
          </span>

          <span
            title="Benchmark Crown Head-to-Head"
            className={`hidden sm:inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${pillarClass(
              nemesis.pillars.crownWinner,
            )}`}
          >
            <Crown className="h-2.5 w-2.5" />
            {pillarGlyph(nemesis.pillars.crownWinner, colorblindMode)}
            {nemesis.pillars.playerHasCrown
              ? 'You'
              : nemesis.pillars.nemesisHasCrown
                ? 'Rival'
                : 'Open'}
          </span>

          <button
            type="button"
            onClick={() => onCounterAction(nemesis.counterTarget)}
            aria-label={`Counter Nemesis: ${ctaLabel}`}
            className="rounded-md border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-extrabold text-cyan-100 hover:bg-cyan-500/35"
          >
            {ctaLabel}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded || isFlip}
            aria-label="Toggle Nemesis Counter-Move Details"
            className="flex h-5 w-5 items-center justify-center rounded border border-slate-700 bg-slate-950/60 text-slate-300 hover:text-white"
          >
            {expanded || isFlip ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {(expanded || isFlip) && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1 text-[10.5px] text-slate-200">
          <span>
            <strong className="text-cyan-300">Counter-Move:</strong> {nemesis.counterMoveHint}
          </span>
          <span className="font-mono text-[10px] text-slate-400">{nemesis.ceoTitle}</span>
        </div>
      )}
    </div>
  );
};
