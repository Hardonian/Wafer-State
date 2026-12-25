import React from 'react';
import { Check, HelpCircle, Lock, X } from 'lucide-react';
import { isExpansionEnabled } from '../sim/expansions';
import { TECH_BY_ID, TECH_TREE, canResearchTech } from '../sim/techTree';
import type { GameState, TechBranch } from '../sim/types';
import { useModalAccessibility } from './useModalAccessibility';

interface TechTreeModalProps {
  state: GameState;
  open: boolean;
  onClose: () => void;
  onResearch: (techId: string) => void;
  onOpenFabipedia: (entryId: string) => void;
}

const BRANCH_META: { id: TechBranch; title: string; subtitle: string; accent: string }[] = [
  {
    id: 'litho',
    title: 'Lithography & Nodes',
    subtitle: 'Shrink from 28nm down to 1.4nm High-NA',
    accent: 'text-violet-300 border-violet-400/35',
  },
  {
    id: 'physics',
    title: 'Yield, Cooling & Physics',
    subtitle: 'Cut defect density & unlock 3D chiplets',
    accent: 'text-cyan-300 border-cyan-400/35',
  },
  {
    id: 'geo',
    title: 'Geopolitics & Supply',
    subtitle: 'Subsidies, microgrids & embargo shields',
    accent: 'text-emerald-300 border-emerald-400/35',
  },
  {
    id: 'space',
    title: 'Space & Orbital Era',
    subtitle: 'LEO silicon, zero-G crystals & Orbital AI',
    accent: 'text-sky-300 border-sky-400/40',
  },
  {
    id: 'frontier',
    title: 'Frontier Horizons (Exp 1)',
    subtitle: '1.0nm Photonics, 0.7nm Cryo-Quantum, Robotics & Lunar',
    accent: 'text-fuchsia-300 border-fuchsia-400/40',
  },
];

export const TechTreeModal: React.FC<TechTreeModalProps> = ({
  state,
  open,
  onClose,
  onResearch,
  onOpenFabipedia,
}) => {
  useModalAccessibility(open, onClose);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="R&D and Geopolitical Tech Tree"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="flex max-h-[92dvh] w-full max-w-7xl flex-col rounded-2xl border border-cyan-400/35 bg-[#0b1322] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-lg font-extrabold text-white">R&amp;D &amp; Geopolitical Tech Tree</h2>
            <p className="text-xs text-slate-300">
              Banked Research:{' '}
              <strong className="font-mono text-indigo-300">{Math.floor(state.rdPoints)} R&amp;D</strong>{' '}
              (+{state.resources.rdPerQuarter}/qtr) · Unlocked:{' '}
              <strong className="font-mono text-emerald-300">
                {state.unlockedTechs.length}/{TECH_TREE.length}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tech Tree"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tech Branches (4 Core + 5th Frontier Horizons Branch when Expansion 1 active) */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-4 md:grid-cols-2 xl:grid-cols-5 sm:p-5">
          {BRANCH_META.filter(
            (br) =>
              br.id !== 'frontier' ||
              isExpansionEnabled(state.enabledExpansions, 'exp1_frontier_horizons'),
          ).map((br) => {
            const nodes = TECH_TREE.filter((t) => t.branch === br.id);
            return (
              <div
                key={br.id}
                className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
              >
                <div className={`border-b pb-2 ${br.accent}`}>
                  <div className="text-xs font-extrabold uppercase tracking-wider">{br.title}</div>
                  <div className="text-[10.5px] text-slate-400">{br.subtitle}</div>
                </div>

                {nodes.map((t) => {
                  const unlocked = state.unlockedTechs.includes(t.id);
                  const check = canResearchTech(t.id, state.unlockedTechs, state.rdPoints);
                  const prereqMet = t.prerequisites.every((p) => state.unlockedTechs.includes(p));

                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border p-3 transition ${
                        unlocked
                          ? 'border-emerald-400/50 bg-emerald-500/12'
                          : check.ok
                            ? 'border-cyan-400/65 bg-cyan-500/12 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                            : 'border-slate-800 bg-slate-950/75 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">{t.name}</div>
                          <div className="text-[10.5px] text-cyan-300">“{t.nickname}”</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenFabipedia(t.fabipediaId)}
                          title="Read in Fabipedia"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="mt-1.5 text-[11px] leading-snug text-slate-300">{t.summary}</p>

                      {t.prerequisites.length > 0 && !unlocked && (
                        <div className="mt-1.5 text-[10px] text-slate-400">
                          Requires:{' '}
                          {t.prerequisites
                            .map((p) => TECH_BY_ID[p]?.name ?? p)
                            .join(' + ')}
                        </div>
                      )}

                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-indigo-300">
                          {unlocked ? 'RESEARCHED' : `${t.costRd} R&D`}
                        </span>

                        {unlocked ? (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            <Check className="h-3 w-3" /> Active
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!check.ok}
                            onClick={() => onResearch(t.id)}
                            className="flex min-h-[32px] items-center gap-1 rounded-lg border border-cyan-400/60 bg-cyan-600/85 px-3 text-[11px] font-bold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-400"
                          >
                            {!prereqMet && <Lock className="h-3 w-3" />}
                            {check.ok ? 'Research' : prereqMet ? 'Need R&D' : 'Locked'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
