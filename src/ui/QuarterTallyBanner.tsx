import React, { useEffect } from 'react';
import { FastForward, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import type { QuarterTallySnapshot } from '../sim/gamification';

interface QuarterTallyBannerProps {
  tally: QuarterTallySnapshot | null;
  visible: boolean;
  reducedMotion: boolean;
  colorblindMode: boolean;
  onDismiss: () => void;
}

export const QuarterTallyBanner: React.FC<QuarterTallyBannerProps> = ({
  tally,
  visible,
  reducedMotion,
  colorblindMode,
  onDismiss,
}) => {
  useEffect(() => {
    if (!visible || !tally) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 3600);
    return () => clearTimeout(timer);
  }, [onDismiss, tally, visible]);

  if (!visible || !tally) return null;

  const rankUp = tally.rivalRankDelta > 0;
  const rankDown = tally.rivalRankDelta < 0;
  const pressPositive = tally.pressScoreDelta >= 0;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Quarter ${tally.quarter} Score Tally`}
      onClick={onDismiss}
      className={`glass-panel absolute left-1/2 top-2.5 z-30 flex w-[min(680px,calc(100%-16px))] -translate-x-1/2 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-400/55 bg-slate-950/92 px-3 py-2 text-xs shadow-[0_12px_36px_rgba(0,0,0,0.65)] ${
        reducedMotion ? '' : 'transition-all duration-200'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-extrabold text-cyan-200">
          <Sparkles className="h-3 w-3 text-cyan-300" />
          Q{tally.quarter} TALLY
        </span>
        {tally.cleanBatchStreak > 0 && (
          <span className="rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-extrabold text-emerald-200">
            {colorblindMode ? '● ' : ''}Clean x{tally.cleanBatchStreak}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
        <span title="Quarterly Wafer & Contract Revenue">
          <span className="text-slate-400">Rev </span>
          <strong className="text-amber-300">${Math.round(tally.revenueM)}M</strong>
        </span>

        <span title="Clean Batch Escalating Yield Bonus Cap">
          <span className="text-slate-400">Yield Bonus </span>
          <strong className="text-emerald-300">
            +{tally.yieldBonusPct.toFixed(1)}%
            {tally.yieldBonusCashM > 0 ? ` (+$${tally.yieldBonusCashM}M)` : ''}
          </strong>
        </span>

        <span title="Silicon Tech Press Score Delta">
          <span className="text-slate-400">Press </span>
          <strong className={pressPositive ? 'text-cyan-200' : 'text-amber-300'}>
            {tally.latestPressScore !== null
              ? `${tally.latestPressScore.toFixed(1)} (${pressPositive ? '+' : ''}${tally.pressScoreDelta.toFixed(1)})`
              : 'Base'}
          </strong>
        </span>

        <span title="Active Streak Flow Multiplier">
          <span className="text-slate-400">Mult </span>
          <strong className="text-violet-300">{tally.streakMultiplier.toFixed(2)}x</strong>
        </span>

        <span
          title="Global Semiconductor Valuation Rank Shift"
          className="inline-flex items-center gap-0.5"
        >
          <span className="text-slate-400">Rank </span>
          <strong className="text-white">#{tally.rivalRank}</strong>
          {rankUp ? (
            <span className="inline-flex items-center text-emerald-300 font-extrabold">
              <TrendingUp className="h-3 w-3" />+{tally.rivalRankDelta}
            </span>
          ) : rankDown ? (
            <span className="inline-flex items-center text-rose-300 font-extrabold">
              <TrendingDown className="h-3 w-3" />
              {tally.rivalRankDelta}
            </span>
          ) : (
            <span className="text-slate-500">—</span>
          )}
        </span>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        aria-label="Skip Quarter Tally"
        className="flex min-h-[26px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300 hover:border-cyan-400 hover:text-white"
      >
        <FastForward className="h-3 w-3" /> Skip
      </button>
    </div>
  );
};
