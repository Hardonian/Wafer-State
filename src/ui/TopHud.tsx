import React from 'react';
import {
  Award,
  BookOpen,
  Building2,
  FileBarChart2,
  FlaskConical,
  Globe2,
  PanelRight,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { type LocaleId, t } from '../i18n';
import { TOTAL_FABIPEDIA_ENTRIES } from '../sim/achievements';
import { REGIONS } from '../sim/regions';
import { TECH_TREE, canResearchTech } from '../sim/techTree';
import type { GameState, NodeTier } from '../sim/types';
import { CAMPAIGN_QUARTERS } from '../sim/types';
import { WaferTitleWordmark } from './WaferTitleWordmark';

interface TopHudProps {
  state: GameState;
  locale: LocaleId;
  colorblindMode: boolean;
  audioMuted: boolean;
  sidebarOpen: boolean;
  onSelectNode: (node: NodeTier) => void;
  onOpenWorldMap: () => void;
  onOpenTech: () => void;
  onOpenStrategy: () => void;
  onOpenChronicle: () => void;
  onOpenFabipedia: (entryId?: string) => void;
  onOpenAwards: () => void;
  onOpenTrophyVault?: () => void;
  rankLabel?: string;
  onOpenSaveMenu: () => void;
  onTakeBridgeLoan?: () => void;
  onToggleAudio: () => void;
  onToggleSidebar: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  locale,
  colorblindMode,
  audioMuted,
  sidebarOpen,
  onSelectNode,
  onOpenWorldMap,
  onOpenTech,
  onOpenStrategy,
  onOpenChronicle,
  onOpenFabipedia,
  onOpenAwards,
  onOpenTrophyVault,
  rankLabel,
  onOpenSaveMenu,
  onTakeBridgeLoan,
  onToggleAudio,
  onToggleSidebar,
}) => {
  const r = state.resources;
  const y = state.yieldBreakdown;
  const region = REGIONS[state.regionId];
  const affordableTechCount = TECH_TREE.filter(
    (t) => canResearchTech(t.id, state.unlockedTechs, state.rdPoints).ok,
  ).length;

  const powerOk = r.powerSupplyMW >= r.powerDemandMW;
  const upwOk = r.upwSupplyML >= r.upwDemandML;
  const coolOk = r.coolingCapacity >= r.thermalLoad;

  return (
    <header className="glass-panel z-30 flex flex-col gap-1.5 border-b border-cyan-400/20 px-2.5 py-1.5 lg:flex-row lg:items-center lg:gap-2 sm:px-3.5">
      {/* Row 1 on mobile / Left+Right on desktop: Brand + Action Buttons */}
      <div className="flex items-center justify-between gap-2 lg:contents">
        {/* Brand + Quarter */}
        <div className="flex shrink-0 items-center lg:border-r lg:border-slate-700/70 lg:pr-2.5">
          <WaferTitleWordmark
            variant="compact"
            subtitle={`${
              state.endlessMode
                ? `∞ Q${state.quarter}`
                : `Q${Math.min(state.quarter, state.quartersLimit || CAMPAIGN_QUARTERS)}/${state.quartersLimit || CAMPAIGN_QUARTERS}`
            } · ${region.name.split(' ')[0]}`}
          />
        </div>

        {/* Action Buttons (>=38px friendly height) — right side on desktop via lg:order-3 */}
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto no-scrollbar lg:order-3 lg:ml-auto lg:gap-1.5">
          <button
            type="button"
            onClick={onOpenWorldMap}
            title="Open Strategic World & Cislunar Atlas (Shortcut: W)"
            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25 lg:min-h-[38px] lg:gap-1.5 lg:px-2.5"
          >
            <Globe2 className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden sm:inline">World</span>
          </button>

          <button
            type="button"
            onClick={onOpenStrategy}
            title="Open Grand Strategy (Corps, People, SKUs, Supply, Covert Ops, Defense & Space) — Shortcut: G"
            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2 text-xs font-bold text-amber-100 transition hover:bg-amber-500/25 lg:min-h-[38px] lg:gap-1.5 lg:px-2.5"
          >
            <Building2 className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">Empire</span>
            {(state.incomingTakeoverBid || state.corpDeals.length > 0) && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-slate-950">
                {state.incomingTakeoverBid ? '!' : state.corpDeals.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenTech}
            title="Open Tech Tree (Shortcut: T)"
            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-violet-400/45 bg-violet-500/20 px-2 text-xs font-bold text-violet-100 transition hover:bg-violet-500/30 lg:min-h-[38px] lg:gap-1.5 lg:px-2.5"
          >
            <FlaskConical className="h-3.5 w-3.5 text-violet-300" />
            <span className="hidden sm:inline">Tech</span>
            {affordableTechCount > 0 && (
              <span className="rounded-full bg-emerald-400 px-1.5 py-0.2 font-mono text-[10px] font-extrabold text-slate-950">
                {affordableTechCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenFabipedia()}
            title="Open Fabipedia Encyclopedia (Shortcut: F)"
            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2 text-xs font-bold text-cyan-100 transition hover:bg-cyan-500/25 lg:min-h-[38px] lg:gap-1.5 lg:px-2.5"
          >
            <BookOpen className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden md:inline">Fabipedia</span>
            <span className="font-mono text-[10px] text-cyan-200">
              {state.unlockedFabipedia.length}/{TOTAL_FABIPEDIA_ENTRIES}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenChronicle}
            aria-label="Open Executive Chronicle"
            title="Open Chronicle & Post-Mortem (Shortcut: C)"
            className="hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-cyan-200 hover:border-cyan-400/50 sm:flex lg:min-h-[38px] lg:min-w-[38px]"
          >
            <FileBarChart2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenAwards}
            title="Achievements & Daily Leaderboard"
            className="hidden min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-2 text-xs font-semibold text-amber-200 hover:border-amber-400/50 sm:flex lg:min-h-[38px]"
          >
            <Award className="h-3.5 w-3.5" />
            <span className="hidden xl:inline font-mono text-[10px]">
              {state.unlockedAchievements.length}/14
            </span>
          </button>

          {onOpenTrophyVault && (
            <button
              type="button"
              onClick={onOpenTrophyVault}
              aria-label="Open Trophy Vault"
              title="Director Trophy Vault (Shortcut: V)"
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-yellow-400/50 bg-yellow-500/15 px-2 text-xs font-bold text-yellow-100 transition hover:bg-yellow-500/25 lg:min-h-[38px]"
            >
              <Award className="h-3.5 w-3.5 text-yellow-300" />
              <span className="hidden font-mono text-[10px] xl:inline">{rankLabel ?? 'Vault'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSaveMenu}
            title="Save / Export / Settings"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 hover:border-cyan-400/50 lg:min-h-[38px] lg:min-w-[38px]"
          >
            <Save className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title="Toggle Procedural SFX (Shortcut: M)"
            className="hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 hover:border-cyan-400/50 sm:flex lg:min-h-[38px] lg:min-w-[38px]"
          >
            {audioMuted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            title="Toggle Telemetry Panel"
            className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border transition lg:min-h-[38px] lg:min-w-[38px] ${
              sidebarOpen
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900/90 text-slate-300'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip (cleanly scrollable, never collides with action buttons at any viewport width) */}
      <div className="flex flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 lg:order-2">
        {/* Cash + Emergency Bridge Credit Pill when cash < $45M */}
        <div className="flex shrink-0 flex-col rounded-lg border border-slate-700/60 bg-slate-900/75 px-2 py-1 min-w-[66px]">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Cash</span>
            {state.cashM < 45 && !state.bridgeLoanTaken && onTakeBridgeLoan && (
              <button
                type="button"
                onClick={onTakeBridgeLoan}
                title="Take one-time +$90M Emergency CapEx Bridge Loan (repaid over 6 quarters)"
                className="rounded bg-amber-500/25 px-1 font-mono text-[8.5px] font-extrabold text-amber-200 hover:bg-amber-500/40"
              >
                +$90M
              </button>
            )}
          </div>
          <span
            className={`font-mono text-xs font-extrabold tabular-nums ${
              state.cashM < 40 ? 'text-rose-400' : 'text-amber-300'
            }`}
          >
            ${Math.round(state.cashM)}M
          </span>
          <span
            className={`font-mono text-[9px] ${
              r.netCashM >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {r.netCashM >= 0 ? '+' : ''}
            ${Math.round(r.netCashM)}M/q
          </span>
        </div>

        {/* Active Process Node Selector */}
        <div className="flex shrink-0 flex-col rounded-lg border border-violet-400/35 bg-slate-900/80 px-1.5 py-1 min-w-[66px]">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Node</span>
          <select
            aria-label="Active Process Node"
            value={state.activeNode}
            onChange={(e) => onSelectNode(e.target.value as NodeTier)}
            className="bg-transparent font-mono text-xs font-extrabold text-violet-300 focus:outline-none cursor-pointer"
          >
            {state.unlockedNodes.map((n) => (
              <option key={n} value={n} className="bg-slate-900 text-white">
                {n}
              </option>
            ))}
          </select>
          <span className="font-mono text-[9px] text-slate-400">Goal ≤2nm</span>
        </div>

        {/* Yield % */}
        <button
          type="button"
          onClick={() => onOpenFabipedia('tech_murphy_yield')}
          aria-label={`Wafer Yield ${y.yieldPct.toFixed(1)} percent`}
          title="Click to learn Murphy-Poisson Yield Physics"
          className="flex shrink-0 flex-col rounded-lg border border-slate-700/60 bg-slate-900/75 px-2 py-1 text-left transition hover:border-emerald-400/50 min-w-[60px]"
        >
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {t(locale, 'hud.yield')}
          </span>
          <span
            className={`font-mono text-xs font-extrabold tabular-nums ${
              y.yieldPct >= 75
                ? 'text-emerald-300'
                : y.yieldPct >= 58
                  ? 'text-amber-300'
                  : 'text-rose-400'
            }`}
          >
            {colorblindMode ? (y.yieldPct >= 75 ? '● ' : y.yieldPct >= 58 ? '▲ ' : '■ ') : ''}
            {y.yieldPct.toFixed(1)}%
          </span>
          <span className="font-mono text-[9px] text-slate-400">Goal 75%</span>
        </button>

        {/* Market Share */}
        <div className="flex shrink-0 flex-col rounded-lg border border-slate-700/60 bg-slate-900/75 px-2 py-1 min-w-[58px]">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Share</span>
          <span className="font-mono text-xs font-extrabold text-cyan-300 tabular-nums">
            {state.marketShare.toFixed(1)}%
          </span>
          <span className="font-mono text-[9px] text-slate-400">Goal 35%</span>
        </div>

        {/* Power / UPW / Cooling compact gauges */}
        <div className="hidden shrink-0 items-center gap-1 lg:flex">
          <div
            className={`flex flex-col rounded-lg border px-1.5 py-1 min-w-[64px] ${
              powerOk
                ? 'border-slate-700/60 bg-slate-900/70'
                : 'border-rose-500/60 bg-rose-950/50'
            }`}
          >
            <span className="text-[9px] font-bold uppercase text-slate-400">Power</span>
            <span className={`font-mono text-[11px] font-bold ${powerOk ? 'text-amber-200' : 'text-rose-300'}`}>
              {Math.round(r.powerDemandMW)}/{Math.round(r.powerSupplyMW)}MW
            </span>
            <span className="font-mono text-[9px] text-slate-400">{powerOk ? 'Stable' : 'SAG!'}</span>
          </div>

          <div
            className={`flex flex-col rounded-lg border px-1.5 py-1 min-w-[74px] ${
              upwOk
                ? 'border-slate-700/60 bg-slate-900/70'
                : 'border-rose-500/60 bg-rose-950/50'
            }`}
          >
            <span className="text-[9px] font-bold uppercase text-slate-400">UPW</span>
            <span className={`font-mono text-[11px] font-bold tabular-nums ${upwOk ? 'text-cyan-200' : 'text-rose-300'}`}>
              {Math.round(r.upwDemandML)}/{Math.round(r.upwSupplyML)} ML/day
            </span>
            <span className="font-mono text-[9px] text-slate-400">{upwOk ? 'Pure' : 'DRY!'}</span>
          </div>

          <div
            className={`flex flex-col rounded-lg border px-1.5 py-1 min-w-[64px] ${
              coolOk
                ? 'border-slate-700/60 bg-slate-900/70'
                : 'border-amber-500/60 bg-amber-950/50'
            }`}
          >
            <span className="text-[9px] font-bold uppercase text-slate-400">Thermal</span>
            <span className={`font-mono text-[11px] font-bold tabular-nums ${coolOk ? 'text-sky-200' : 'text-amber-300'}`}>
              {Math.round(r.thermalLoad)}/{Math.round(r.coolingCapacity)} W
            </span>
            <span className="font-mono text-[9px] text-slate-400">{coolOk ? 'Cool' : 'HOT!'}</span>
          </div>
        </div>

        {/* Brinkmanship Escalation Track (25 Watchlist / 45 Tariffs / 70 Sanctions / 90 Redline) */}
        <button
          type="button"
          onClick={() => onOpenFabipedia('m7_brinkmanship_thresholds')}
          title="Brinkmanship Thresholds: 25 Watchlist · 45 Tariffs · 70 Sanction Lock · 90 Redline · 100 Embargo"
          className="flex shrink-0 flex-col rounded-lg border border-slate-700/60 bg-slate-900/75 px-2 py-1 text-left transition hover:border-rose-400/50 min-w-[78px]"
        >
          <div className="flex items-center justify-between text-[9px] font-bold uppercase text-slate-400">
            <span>Tension</span>
            <span
              className={`font-mono ${
                state.tension >= 70
                  ? 'text-rose-400'
                  : state.tension >= 45
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              {colorblindMode ? (state.tension >= 70 ? '■ ' : state.tension >= 45 ? '▲ ' : '● ') : ''}
              {Math.round(state.tension)}
            </span>
          </div>
          <div className="relative mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                state.tension >= 70
                  ? 'bg-rose-500'
                  : state.tension >= 45
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(2, state.tension))}%` }}
            />
            <span className="absolute top-0 bottom-0 left-[25%] w-px bg-slate-950/80" />
            <span className="absolute top-0 bottom-0 left-[45%] w-px bg-white/60" />
            <span className="absolute top-0 bottom-0 left-[70%] w-px bg-rose-200/80" />
            <span className="absolute top-0 bottom-0 left-[90%] w-px bg-rose-400" />
          </div>
          <span className="mt-0.5 font-mono text-[8.5px] text-slate-400">
            {state.tension >= 90
              ? 'REDLINE!'
              : state.tension >= 70
                ? 'SANCTIONS'
                : state.tension >= 45
                  ? 'TARIFFS'
                  : `${r.tensionDelta >= 0 ? `+${r.tensionDelta.toFixed(1)}` : r.tensionDelta.toFixed(1)}/q`}
          </span>
        </button>

        {/* R&D */}
        <div className="flex shrink-0 flex-col rounded-lg border border-slate-700/60 bg-slate-900/75 px-2 py-1 min-w-[54px]">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">R&amp;D</span>
          <span className="font-mono text-xs font-extrabold text-indigo-300 tabular-nums">
            {Math.floor(state.rdPoints)}
          </span>
          <span className="font-mono text-[9px] text-slate-400">+{r.rdPerQuarter}/q</span>
        </div>
      </div>
    </header>
  );
};
