import React, { useState } from 'react';
import {
  AlertTriangle,
  BellOff,
  BellRing,
  Crosshair,
  HelpCircle,
  Lightbulb,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { BUILDINGS } from '../sim/buildings';
import type { AdvisorTip } from '../sim/types';

interface FlowCoachProps {
  tip: AdvisorTip;
  colorblindMode: boolean;
  onFocusCamera: (tile: { x: number; y: number }) => void;
  onDirectAction: (tip: AdvisorTip) => void;
  onOpenFabipedia: (entryId: string) => void;
}

export const FlowCoach: React.FC<FlowCoachProps> = ({
  tip,
  colorblindMode,
  onFocusCamera,
  onDirectAction,
  onOpenFabipedia,
}) => {
  const [snoozedTipId, setSnoozedTipId] = useState<string | null>(null);
  const [snoozeAllCalm, setSnoozeAllCalm] = useState(false);

  // Critical alerts wake calm snooze automatically unless player explicitly snoozed this exact critical tip
  const isSnoozed =
    snoozedTipId === tip.id || (snoozeAllCalm && tip.severity !== 'critical');

  if (isSnoozed) {
    return (
      <div
        role="region"
        aria-label="Ambient Flow Coach (Snoozed)"
        className="z-20 flex items-center justify-between border-b border-slate-800 bg-slate-950/85 px-3 py-1 text-[11px] text-slate-400"
      >
        <span>Dr. Maya Lin · Ambient Coach snoozed for calm flow</span>
        <button
          type="button"
          onClick={() => {
            setSnoozedTipId(null);
            setSnoozeAllCalm(false);
          }}
          aria-label="Wake Ambient Coach"
          className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-cyan-300 hover:border-cyan-400"
        >
          <BellRing className="h-3 w-3" /> Resume Tips
        </button>
      </div>
    );
  }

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

  const shapeMarker = !colorblindMode
    ? ''
    : tip.severity === 'critical'
      ? '■ '
      : tip.severity === 'warning'
        ? '▲ '
        : '● ';

  const targetTile = tip.focusTile ?? tip.recommendedBuild;
  const actionLabel = tip.recommendedBuild
    ? `Equip ${BUILDINGS[tip.recommendedBuild.type].nickname}`
    : tip.directAction === 'open_tech'
      ? 'Open Tech'
      : tip.directAction === 'open_sku'
        ? 'Open SKUs'
        : tip.directAction === 'open_empire'
          ? 'Open Empire'
          : null;

  return (
    <div
      role="region"
      aria-label="Ambient Flow Coach"
      className={`z-20 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs backdrop-blur-md ${palette}`}
    >
      <div className="flex min-w-[170px] flex-1 items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-950/60">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1 leading-snug line-clamp-2 sm:line-clamp-none">
          <span className="font-bold text-white">{shapeMarker}Dr. Maya Lin:</span>{' '}
          <span className="font-semibold">{tip.title}</span>
          <span className="hidden text-slate-200/90 lg:inline"> — {tip.message}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {targetTile && (
          <button
            type="button"
            onClick={() => onFocusCamera({ x: targetTile.x, y: targetTile.y })}
            aria-label={`Focus camera on pad ${targetTile.x + 1}, ${targetTile.y + 1}`}
            title="Pan camera directly to this campus tile"
            className="flex min-h-[28px] items-center gap-1 rounded-lg border border-cyan-400/40 bg-slate-950/70 px-2 py-0.5 text-[11px] font-bold text-cyan-200 hover:border-cyan-300 hover:text-white"
          >
            <Crosshair className="h-3 w-3" />
            <span className="hidden sm:inline">Focus</span>
          </button>
        )}

        {actionLabel && (
          <button
            type="button"
            onClick={() => onDirectAction(tip)}
            className="min-h-[28px] rounded-lg border border-white/25 bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:bg-slate-900"
          >
            {actionLabel}
          </button>
        )}

        {tip.fabipediaId && (
          <button
            type="button"
            onClick={() => onOpenFabipedia(tip.fabipediaId!)}
            aria-label="Open related Fabipedia entry"
            title="Learn the science behind this tip in Fabipedia"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-slate-950/60 text-cyan-200 hover:border-cyan-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setSnoozedTipId(tip.id);
            if (tip.severity !== 'critical') setSnoozeAllCalm(true);
          }}
          aria-label="Snooze Tip"
          title="Snooze coach tip for distraction-free flow"
          className="flex min-h-[28px] items-center gap-1 rounded-lg border border-white/15 bg-slate-950/60 px-2 py-0.5 text-[10.5px] font-semibold text-slate-300 hover:border-slate-400 hover:text-white"
        >
          <BellOff className="h-3 w-3" />
          <span className="hidden md:inline">Snooze Tip</span>
        </button>
      </div>
    </div>
  );
};
