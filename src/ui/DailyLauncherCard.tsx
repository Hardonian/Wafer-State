import React, { useState } from 'react';
import { ClipboardPaste, Copy, Trophy } from 'lucide-react';
import {
  type DailyChallengeHistoryEntry,
  type DailySeedChallengeSpec,
  decodeChallengeCode,
} from '../sim/dailySeed';
import { RUN_MUTATORS } from '../sim/mutators';
import { REGIONS } from '../sim/regions';
import type { DifficultyId, RegionId } from '../sim/types';

export interface CodeLaunchPayload {
  seedCode: string;
  regionId: RegionId;
  difficulty: DifficultyId;
  mutators: import('../sim/mutators').MutatorId[];
}

interface DailyLauncherCardProps {
  spec: DailySeedChallengeSpec;
  history: readonly DailyChallengeHistoryEntry[];
  onLaunchCode: (payload: CodeLaunchPayload) => void;
}

export const DailyLauncherCard: React.FC<DailyLauncherCardProps> = ({
  spec,
  history,
  onLaunchCode,
}) => {
  const [pasted, setPasted] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const todayBest = history.find((h) => h.dateKey === spec.dateKey);
  const recent = history.slice(0, 7);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(spec.challengeCode);
      setNotice(`Copied ${spec.challengeCode}`);
    } catch {
      setNotice(`Challenge Code: ${spec.challengeCode}`);
    }
  };

  const launchPasted = () => {
    const res = decodeChallengeCode(pasted);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onLaunchCode({
      seedCode: res.seedCode,
      regionId: res.regionId,
      difficulty: res.difficulty,
      mutators: res.mutators,
    });
  };

  return (
    <div
      aria-label="Daily Seed Challenge Launcher"
      className="mt-4 space-y-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Daily Seed Challenge · {spec.dateKey} (UTC)
          </div>
          <div className="mt-1 text-sm font-bold text-white">
            Seed <span className="font-mono text-cyan-300">{spec.seedCode}</span> · Corridor{' '}
            <span className="text-emerald-300">{REGIONS[spec.regionId].name}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {spec.mutators.map((m) => (
              <span
                key={m}
                title={RUN_MUTATORS[m].tagline}
                className="rounded-full border border-violet-400/50 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-200"
              >
                {RUN_MUTATORS[m].shapeMarker} {RUN_MUTATORS[m].name}
              </span>
            ))}
          </div>
        </div>
        {todayBest && (
          <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/60 px-3 py-2 text-right">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-300">
              <Trophy className="h-3.5 w-3.5" /> Today’s Personal Best
            </div>
            <div className="font-mono text-lg font-extrabold text-white">{todayBest.score}</div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono text-xs">
        <div className="rounded-lg border border-amber-700/60 bg-slate-950/70 p-2 text-center">
          <div className="text-[10px] text-amber-500">■ BRONZE</div>
          <div className="font-extrabold text-amber-300">{spec.thresholds.bronze}</div>
        </div>
        <div className="rounded-lg border border-slate-400/50 bg-slate-950/70 p-2 text-center">
          <div className="text-[10px] text-slate-300">▲ SILVER</div>
          <div className="font-extrabold text-slate-100">{spec.thresholds.silver}</div>
        </div>
        <div className="rounded-lg border border-yellow-400/60 bg-slate-950/70 p-2 text-center">
          <div className="text-[10px] text-yellow-300">● GOLD</div>
          <div className="font-extrabold text-yellow-200">{spec.thresholds.gold}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-[11px] text-cyan-200">
          {spec.challengeCode}
        </code>
        <button
          type="button"
          onClick={copyCode}
          aria-label="Copy Challenge Code"
          className="flex min-h-[36px] items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-600/70 px-3 text-xs font-bold text-white hover:bg-cyan-500"
        >
          <Copy className="h-3.5 w-3.5" /> Copy Code
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label="Paste Challenge Code"
          placeholder="Paste a friend’s WFC1-... Challenge Code"
          className="min-h-[36px] min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 font-mono text-[11px] text-slate-100 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="button"
          disabled={!pasted.trim()}
          onClick={launchPasted}
          aria-label="Launch Pasted Challenge Code"
          className="flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-600/30 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-600/45 disabled:opacity-40"
        >
          <ClipboardPaste className="h-3.5 w-3.5" /> Launch Code
        </button>
      </div>
      {notice && (
        <div role="status" className="text-[11px] font-semibold text-cyan-300">
          {notice}
        </div>
      )}

      {recent.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Personal Best History (last 30 days · showing {recent.length})
          </div>
          {recent.map((h) => (
            <div
              key={h.dateKey}
              className="flex items-center justify-between rounded-md bg-slate-950/70 px-2.5 py-1 font-mono text-[11px]"
            >
              <span className="text-cyan-300">{h.dateKey}</span>
              <span className="uppercase text-amber-200">{h.medal === 'none' ? '—' : h.medal}</span>
              <span className="font-bold text-amber-300">{h.score}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
