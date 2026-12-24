import React from 'react';
import { ArrowUpCircle, HelpCircle, Trash2, X } from 'lucide-react';
import { BUILDINGS } from '../sim/buildings';
import { getEffectiveBuildCostM, getEffectiveUpgradeCostM } from '../sim/engine';
import type { GameState } from '../sim/types';

interface TileInspectorProps {
  state: GameState;
  tilePos: { x: number; y: number } | null;
  onUpgrade: (x: number, y: number) => void;
  onDemolish: (x: number, y: number) => void;
  onClose: () => void;
  onOpenFabipedia: (entryId: string) => void;
}

export const TileInspector: React.FC<TileInspectorProps> = ({
  state,
  tilePos,
  onUpgrade,
  onDemolish,
  onClose,
  onOpenFabipedia,
}) => {
  if (!tilePos) return null;
  const tile = state.grid[tilePos.y]?.[tilePos.x];
  const b = tile?.building;
  if (!tile || !b) return null;

  const def = BUILDINGS[b.type];
  const upgCost = getEffectiveUpgradeCostM(state, b);
  const canUpgrade = b.level < 3 && state.cashM >= upgCost;
  const refund = Math.round(getEffectiveBuildCostM(state, b.type) * 0.5 * b.level);

  return (
    <div className="glass-panel absolute left-3 top-3 z-20 w-[264px] max-w-[calc(100%-24px)] rounded-xl p-3 shadow-2xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: def.color }} />
            <span className="text-sm font-extrabold text-white">{def.nickname}</span>
            <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.2 font-mono text-[10px] font-bold text-cyan-200">
              Tier {b.level}/3
            </span>
          </div>
          <div className="text-[11px] text-slate-400">{def.name}</div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenFabipedia(def.fabipediaId)}
            title="Open in Fabipedia"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-cyan-300 hover:border-cyan-400"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inspector"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Status pill */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span
          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${
            b.health === 'optimal'
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              : b.health === 'strained'
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                : 'border-rose-400/50 bg-rose-500/20 text-rose-300'
          }`}
        >
          {b.health === 'optimal'
            ? 'Optimal Operation'
            : b.health === 'strained'
              ? 'Thermal / Dust Strain'
              : 'Utility Bottleneck!'}
        </span>
        {b.adjacencyBonus > 0 && (
          <span className="font-mono text-[10px] font-bold text-emerald-300">
            +{Math.round(b.adjacencyBonus * 100)}% Synergy
          </span>
        )}
      </div>

      <p className="mt-2 text-[11px] leading-snug text-slate-300">{def.shortRole}</p>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950/60 p-2 font-mono text-[10px]">
        <div>
          <span className="text-slate-400">Power:</span>{' '}
          <span className={def.powerMW >= 0 ? 'text-amber-300' : 'text-slate-200'}>
            {def.powerMW > 0 ? `+${def.powerMW}` : def.powerMW} MW
          </span>
        </div>
        <div>
          <span className="text-slate-400">UPW:</span>{' '}
          <span className={def.upwML >= 0 ? 'text-cyan-300' : 'text-slate-200'}>
            {def.upwML > 0 ? `+${def.upwML}` : def.upwML} ML
          </span>
        </div>
        <div>
          <span className="text-slate-400">Thermal:</span>{' '}
          <span className={def.thermal >= 0 ? 'text-sky-300' : 'text-amber-200'}>
            {def.thermal > 0 ? `+${def.thermal} Cool` : `${def.thermal} Heat`}
          </span>
        </div>
        <div>
          <span className="text-slate-400">Upkeep:</span>{' '}
          <span className="text-rose-300">${def.upkeepM.toFixed(1)}M/q</span>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={!canUpgrade}
          onClick={() => onUpgrade(b.x, b.y)}
          className="flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-600/80 px-2.5 text-xs font-bold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowUpCircle className="h-3.5 w-3.5" />
          {b.level >= 3 ? 'Max Tier' : `Upgrade $${upgCost}M`}
        </button>
        <button
          type="button"
          onClick={() => onDemolish(b.x, b.y)}
          className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-rose-500/45 bg-rose-500/15 px-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
        >
          <Trash2 className="h-3.5 w-3.5" />
          +${refund}M
        </button>
      </div>
    </div>
  );
};
