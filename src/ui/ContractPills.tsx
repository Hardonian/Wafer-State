import React from 'react';
import { Check, Target, X } from 'lucide-react';
import type { SideContract } from '../sim/contracts';

interface ContractPillsProps {
  contracts: readonly SideContract[];
  colorblindMode: boolean;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}

export const ContractPills: React.FC<ContractPillsProps> = ({
  contracts,
  colorblindMode,
  onAccept,
  onDecline,
}) => {
  const visible = contracts.filter(
    (c) => c.status === 'offered' || c.status === 'active' || c.status === 'completed',
  );
  if (visible.length === 0) return null;
  return (
    <div
      role="region"
      aria-label="Side Contracts"
      className="z-20 flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-950/80 px-2.5 py-1 text-[11px]"
    >
      <span className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-slate-400">
        <Target className="h-3 w-3" /> Contracts
      </span>
      {visible.map((c) => {
        const pct = Math.min(100, Math.round((c.progress / Math.max(1, c.target)) * 100));
        const tone =
          c.status === 'completed'
            ? 'border-emerald-400/70 bg-emerald-950/70 text-emerald-100'
            : c.status === 'active'
              ? 'border-cyan-400/50 bg-slate-900 text-slate-100'
              : 'border-amber-400/50 bg-amber-950/50 text-amber-100';
        const marker = !colorblindMode
          ? ''
          : c.status === 'completed'
            ? '● '
            : c.status === 'active'
              ? '▲ '
              : '■ ';
        return (
          <div
            key={c.id}
            data-contract-status={c.status}
            aria-label={`${c.title}: ${c.objectiveText}. Reward ${c.rewardText}. Status ${c.status}`}
            className={`flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 ${tone}`}
          >
            <span className="truncate font-semibold">
              {marker}
              {c.status === 'completed' ? 'Done: ' : ''}
              {c.objectiveText}
            </span>
            {c.status === 'active' && (
              <span className="shrink-0 font-mono text-[10px] text-cyan-300">
                {pct}% ({Math.min(c.progress, c.target)}/{c.target} {c.unit})
              </span>
            )}
            <span className="hidden shrink-0 font-mono text-[10px] text-amber-200 md:inline">
              {c.rewardText}
            </span>
            {c.status === 'offered' && (
              <>
                <button
                  type="button"
                  onClick={() => onAccept(c.id)}
                  aria-label={`Accept contract ${c.title}`}
                  className="flex min-h-[22px] items-center gap-0.5 rounded-full bg-emerald-500/25 px-1.5 font-bold text-emerald-200 hover:bg-emerald-500/40"
                >
                  <Check className="h-3 w-3" /> Accept
                </button>
                <button
                  type="button"
                  onClick={() => onDecline(c.id)}
                  aria-label={`Decline contract ${c.title} (no penalty)`}
                  className="flex min-h-[22px] items-center gap-0.5 rounded-full bg-slate-800 px-1.5 font-semibold text-slate-300 hover:bg-slate-700"
                >
                  <X className="h-3 w-3" /> Decline
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
