import React from 'react';
import { HelpCircle, Sparkles, AlertTriangle, ShieldAlert, Lightbulb } from 'lucide-react';
import { BUILDINGS } from '../sim/buildings';
import type { AdvisorTip, BuildingType } from '../sim/types';

interface AdvisorBarProps {
  tip: AdvisorTip;
  onSelectRecommendedTool?: (type: BuildingType) => void;
  onOpenFabipedia: (entryId: string) => void;
}

export const AdvisorBar: React.FC<AdvisorBarProps> = ({
  tip,
  onSelectRecommendedTool,
  onOpenFabipedia,
}) => {
  const palette =
    tip.severity === 'critical'
      ? 'border-rose-500/45 bg-rose-950/65 text-rose-100'
      : tip.severity === 'warning'
        ? 'border-amber-500/45 bg-amber-950/55 text-amber-100'
        : tip.severity === 'opportunity'
          ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-100'
          : 'border-cyan-400/30 bg-slate-900/80 text-slate-100';

  const Icon =
    tip.severity === 'critical'
      ? ShieldAlert
      : tip.severity === 'warning'
        ? AlertTriangle
        : tip.severity === 'opportunity'
          ? Sparkles
          : Lightbulb;

  return (
    <div
      className={`z-20 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs backdrop-blur-md ${palette}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-950/60">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1 truncate sm:whitespace-normal">
          <span className="font-bold text-white">Dr. Maya Lin:</span>{' '}
          <span className="font-semibold">{tip.title}</span>
          <span className="hidden text-slate-200/90 md:inline"> — {tip.message}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {tip.recommendedBuild && onSelectRecommendedTool && (
          <button
            type="button"
            onClick={() => onSelectRecommendedTool(tip.recommendedBuild!.type)}
            className="rounded-lg border border-white/25 bg-slate-950/70 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-slate-900"
          >
            Equip {BUILDINGS[tip.recommendedBuild.type].nickname}
          </button>
        )}
        {tip.fabipediaId && (
          <button
            type="button"
            onClick={() => onOpenFabipedia(tip.fabipediaId!)}
            title="Learn the science behind this tip in Fabipedia"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-slate-950/60 text-cyan-200 hover:border-cyan-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
