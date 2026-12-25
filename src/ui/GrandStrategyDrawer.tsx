import React, { useState } from 'react';
import {
  Building2,
  Cpu,
  EyeOff,
  HelpCircle,
  Package,
  Rocket,
  Shield,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { BACKROOM_DEAL_LIST, type BackroomDealId } from '../sim/backroom';
import { acceptCorpDeal } from '../sim/corps';
import {
  DEFENSE_TIERS,
  SPACE_VICTORY_LAUNCHES_REQUIRED,
  SPACE_VICTORY_MIN_YIELD,
  getOrbitalLaunchSpec,
} from '../sim/defense_space';
import { COVERT_OP_LIST, type CovertOpId } from '../sim/espionage';
import {
  COMPUTE_CLASS_LIST,
  type ComputeClassId,
  type MemoryTier,
  type PackagingLayout,
} from '../sim/hardware';
import { TRANSIT_LANES, type TransitLaneId } from '../sim/logistics';
import { getStakePurchaseCostM, getTakeoverCostM } from '../sim/ma';
import { getMutatorModifiers } from '../sim/mutators';
import { useModalAccessibility } from './useModalAccessibility';
import type { ScientistAssignment } from '../sim/scientists';
import { type AllocationTarget, computeDieBinning, evaluateSkuBottleneckAndPress } from '../sim/skus';
import type { MaterialId } from '../sim/supplyChain';
import type { GameState } from '../sim/types';

export type StrategyTabId =
  | 'corps'
  | 'ops'
  | 'defense_space'
  | 'people'
  | 'silicon'
  | 'supply';

interface GrandStrategyDrawerProps {
  open: boolean;
  initialTab: StrategyTabId;
  state: GameState;
  onClose: () => void;
  onOpenFabipedia: (entryId: string) => void;
  onAcceptDeal: (dealId: string) => void;
  onBuyStake: (corpId: string) => void;
  onSellStake: (corpId: string) => void;
  onTakeover: (corpId: string) => void;
  onDefendBid: (defense: 'poison_pill' | 'sovereign_veto') => void;
  onCovertOp: (opId: CovertOpId, targetCorpId?: string) => void;
  onBackroomDeal: (dealId: BackroomDealId) => void;
  onUpgradeDefense: () => void;
  onLaunchOrbital: () => void;
  onInteractChar: (charId: string, action: 'build_rapport' | 'cash_favor' | 'loyalty_check') => void;
  onRecruitScientist: (sciId: string) => void;
  onAssignScientist: (sciId: string, assignment: ScientistAssignment) => void;
  onScientistPolicy: (sciId: string, policy: 'publish_open' | 'classify_secret' | 'counter_offer') => void;
  onLaunchSku: (opts: {
    computeClass: ComputeClassId;
    codename: string;
    tdpWatts: number;
    clockBoostPct: number;
    layout: PackagingLayout;
    memoryTier: MemoryTier;
    msrpMultiplier: number;
    allocation: AllocationTarget;
  }) => void;
  onToggleSkuActive: (skuId: string, active: boolean) => void;
  onManageMaterial: (
    matId: MaterialId,
    action: 'switch_supplier' | 'dual_source' | 'stockpile' | 'offtake' | 'vertical_integrate',
  ) => void;
  onSetTransitLane: (lane: TransitLaneId) => void;
  onUpgradeEsd: () => void;
}

const TABS: { id: StrategyTabId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'corps', label: 'Corps & M&A', icon: Building2 },
  { id: 'people', label: 'People', icon: Users },
  { id: 'silicon', label: 'Silicon & SKUs', icon: Cpu },
  { id: 'supply', label: 'Supply & Logistics', icon: Truck },
  { id: 'ops', label: 'Covert & Backroom', icon: EyeOff },
  { id: 'defense_space', label: 'Defense & Space', icon: Rocket },
];

export const GrandStrategyDrawer: React.FC<GrandStrategyDrawerProps> = (props) => {
  const { open, initialTab, state, onClose, onOpenFabipedia } = props;
  const [tab, setTab] = useState<StrategyTabId>(initialTab);
  const [selectedCorpTarget, setSelectedCorpTarget] = useState<string>('formosa_foundry');
  const [peopleSub, setPeopleSub] = useState<'scientists' | 'characters'>('scientists');

  // Silicon SKU Designer form state
  const [skuClass, setSkuClass] = useState<ComputeClassId>('datacenter_gpu');
  const [skuName, setSkuName] = useState('');
  const [skuLayout, setSkuLayout] = useState<PackagingLayout>('chiplet_3d');
  const [skuMem, setSkuMem] = useState<MemoryTier>('hbm3e_class');
  const [skuMsrp, setSkuMsrp] = useState(1.0);
  const [skuClockBoost, setSkuClockBoost] = useState(0);
  const [skuAlloc, setSkuAlloc] = useState<AllocationTarget>('cloud');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useModalAccessibility(open, onClose);

  if (!open) return null;

  const tapeOutCostM = getMutatorModifiers(state.activeMutators).skuTapeOutCostM;

  const launchSpec = getOrbitalLaunchSpec(state);
  const curDef = DEFENSE_TIERS[state.defenseTier];
  const nextDef = state.defenseTier < 3 ? DEFENSE_TIERS[(state.defenseTier + 1) as 1 | 2 | 3] : null;
  const previewClassSpec = COMPUTE_CLASS_LIST.find((c) => c.id === skuClass) ?? COMPUTE_CLASS_LIST[0]!;
  const previewBin = computeDieBinning(
    state.yieldBreakdown.effectiveDefectDensity,
    previewClassSpec.baseDieAreaMm2,
    skuLayout,
  );
  const previewPress = evaluateSkuBottleneckAndPress({
    computeClass: skuClass,
    nodeTier: state.activeNode,
    tdpWatts: previewClassSpec.defaultTdpWatts,
    clockBoostPct: skuClockBoost,
    layout: skuLayout,
    memoryTier: skuMem,
    msrpMultiplier: skuMsrp,
    flagshipPct: previewBin.flagshipPct,
    hasCryoCoolingTech: state.unlockedTechs.includes('cryo_cooling'),
    hasThermalScientist: state.scientists.some(
      (s) => s.recruited && s.specialty === 'Thermal/Microfluidics Engineer',
    ),
    hasCompilerScientist: state.scientists.some(
      (s) => s.recruited && s.specialty === 'AI/Tensor Compiler Lead',
    ),
    unlockedTechCount: state.unlockedTechs.length,
  });
  const ownedCorpsCount = state.corps.filter((c) => c.acquiredByPlayer).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Grand Strategy Command Deck"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-md sm:p-5"
    >
      <div className="flex max-h-[93dvh] w-full max-w-6xl flex-col rounded-2xl border border-cyan-400/35 bg-[#0a1222] shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-base font-extrabold tracking-wide text-white sm:text-lg">
              GRAND STRATEGY COMMAND DECK
            </h2>
            <p className="text-[11px] text-slate-400">
              Cash <strong className="font-mono text-amber-300">${Math.round(state.cashM)}M</strong> · R&amp;D{' '}
              <strong className="font-mono text-indigo-300">{Math.floor(state.rdPoints)}</strong> · Tension{' '}
              <strong className="font-mono text-rose-300">{Math.round(state.tension)}</strong> · Suspicion{' '}
              <strong className="font-mono text-violet-300">{Math.round(state.suspicion)}</strong> · Audit{' '}
              <strong className="font-mono text-amber-200">{Math.round(state.auditHeat)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Grand Strategy"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800 px-4 py-2 no-scrollbar">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* ==================== TAB 1: CORPS & M&A ==================== */}
          {tab === 'corps' && (
            <div className="space-y-4">
              {state.incomingTakeoverBid && (
                <div className="rounded-xl border border-rose-500/60 bg-rose-950/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold uppercase text-rose-300">
                        HOSTILE TAKEOVER ALERT!
                      </div>
                      <p className="text-xs text-rose-100">
                        <strong>{state.incomingTakeoverBid.corpName}</strong> launched an unsolicited buyout raid! Defend control immediately:
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => props.onDefendBid('poison_pill')}
                        className="rounded-lg border border-amber-400/60 bg-amber-600/80 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Poison Pill (-$34M)
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onDefendBid('sovereign_veto')}
                        className="rounded-lg border border-cyan-400/60 bg-cyan-600/80 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Sovereign Veto (+10 Tension)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Takeover Dominance Victory Meter */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-400/30 bg-violet-950/25 px-3.5 py-2.5 text-xs">
                <span>
                  <strong className="text-violet-200">Takeover Victory Track:</strong> Own{' '}
                  <strong className="font-mono text-white">{ownedCorpsCount}/3</strong> Mega-Corps (incl. 1 Foundry) at ≥30% share.
                </span>
                <button
                  type="button"
                  onClick={() => onOpenFabipedia('corp_antitrust_ma')}
                  className="flex items-center gap-1 text-cyan-300 hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" /> M&amp;A Guide
                </button>
              </div>

              {/* Dynamic Quarterly Deals */}
              {state.corpDeals.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Active Quarterly Deals ({state.corpDeals.length})
                  </div>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                    {state.corpDeals.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-col justify-between rounded-xl border border-emerald-400/35 bg-emerald-950/20 p-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-white">{d.title}</span>
                            <button
                              type="button"
                              onClick={() => onOpenFabipedia(d.fabipediaId)}
                              className="text-cyan-300"
                            >
                              <HelpCircle className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="text-[10.5px] text-emerald-300">{d.nickname}</div>
                          <p className="mt-1 text-[11px] text-slate-300">{d.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => props.onAcceptDeal(d.id)}
                          disabled={state.cashM < d.costCashM}
                          className="mt-2.5 min-h-[34px] w-full rounded-lg border border-emerald-400/50 bg-emerald-600/75 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
                        >
                          Accept ({d.costCashM > 0 ? `-$${d.costCashM}M` : `+$${d.rewardCashM}M`})
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 10 Living AI Corporations */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {state.corps.map((c) => {
                  const stakeCost = getStakePurchaseCostM(c, 15);
                  const takeoverCost = getTakeoverCostM(c, {
                    interestRatePct: state.macro?.interestRatePct,
                    hasActiveDebt: state.bridgeLoanQuartersLeft > 0,
                  });
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 ${
                        c.acquiredByPlayer
                          ? 'border-emerald-400/55 bg-emerald-950/25'
                          : c.distressed
                            ? 'border-amber-400/50 bg-amber-950/20'
                            : 'border-slate-800 bg-slate-900/75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white">{c.name}</span>
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[9.5px] font-bold text-cyan-300">
                              {c.acquiredByPlayer ? 'OWNED 100%' : c.posture}
                            </span>
                            {c.distressed && !c.acquiredByPlayer && (
                              <span className="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                DISTRESSED
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-400">
                            “{c.nickname}” · Node {c.node} · Yield {c.yieldPct}% · Cap ${c.marketCapM}M
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenFabipedia(c.fabipediaId)}
                          className="text-slate-400 hover:text-cyan-300"
                        >
                          <HelpCircle className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1.5 text-[11px] text-slate-300">{c.perkSummary}</p>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={c.attitude >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          Attitude: {c.attitude > 0 ? `+${c.attitude}` : c.attitude}
                        </span>
                        <span className="text-amber-300">Share: ${c.sharePrice}</span>
                        <span className="text-cyan-300">Your Stake: {c.playerStakePct}%</span>
                      </div>

                      {!c.acquiredByPlayer && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={state.cashM < stakeCost || c.playerStakePct >= 60}
                            onClick={() => props.onBuyStake(c.id)}
                            className="flex-1 rounded-lg border border-cyan-400/50 bg-cyan-600/25 px-2 py-1.5 text-[11px] font-bold text-cyan-100 hover:bg-cyan-600/40 disabled:opacity-40"
                          >
                            Buy 15% (${stakeCost}M)
                          </button>
                          {c.playerStakePct >= 15 && (
                            <button
                              type="button"
                              onClick={() => props.onSellStake(c.id)}
                              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-200"
                            >
                              Sell 15%
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={state.cashM < takeoverCost}
                            onClick={() => props.onTakeover(c.id)}
                            className="flex-1 rounded-lg border border-violet-400/55 bg-violet-600/65 px-2 py-1.5 text-[11px] font-bold text-white hover:bg-violet-500 disabled:opacity-40"
                          >
                            Takeover (${takeoverCost}M)
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: PEOPLE (SCIENTISTS & CHARACTERS) ==================== */}
          {tab === 'people' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPeopleSub('scientists')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      peopleSub === 'scientists'
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    Principal Scientists ({state.scientists.filter((s) => s.recruited).length}/{state.scientists.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeopleSub('characters')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      peopleSub === 'characters'
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    Key Figures ({state.characters.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenFabipedia(peopleSub === 'scientists' ? 'm4_scientists_rd' : 'm4_characters_diplomacy')}
                  className="flex items-center gap-1 text-xs text-cyan-300 hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" /> Guide
                </button>
              </div>

              {peopleSub === 'scientists' ? (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {state.scientists.map((s) => (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-3 ${
                        s.poachAlertActive
                          ? 'border-rose-500/60 bg-rose-950/30'
                          : s.recruited
                            ? 'border-cyan-400/40 bg-slate-900/80'
                            : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white">{s.name}</span>
                            <span className="rounded bg-indigo-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-200">
                              Tier {s.skillTier}
                            </span>
                          </div>
                          <div className="text-[11px] text-cyan-300">
                            {s.specialty} · “{s.nickname}”
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenFabipedia(s.fabipediaId)}
                          className="text-slate-400 hover:text-cyan-300"
                        >
                          <HelpCircle className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-300">{s.bonusSummary}</p>
                      <div className="mt-2 flex gap-3 font-mono text-[10px] text-slate-400">
                        <span>Salary: ${s.salaryPerQuarterM}M/q</span>
                        {s.recruited && (
                          <>
                            <span className="text-emerald-300">Morale: {s.morale}</span>
                            <span className={s.burnout > 65 ? 'text-rose-400 font-bold' : 'text-amber-300'}>
                              Burnout: {s.burnout}
                            </span>
                          </>
                        )}
                      </div>

                      {!s.recruited ? (
                        <button
                          type="button"
                          disabled={state.cashM < s.hireCostM}
                          onClick={() => props.onRecruitScientist(s.id)}
                          className="mt-2.5 min-h-[34px] w-full rounded-lg border border-emerald-400/50 bg-emerald-600/75 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
                        >
                          Recruit Scientist (-${s.hireCostM}M)
                        </button>
                      ) : (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex gap-1">
                            {(['cleanroom', 'rd', 'sabbatical'] as ScientistAssignment[]).map((a) => (
                              <button
                                key={a}
                                type="button"
                                onClick={() => props.onAssignScientist(s.id, a)}
                                className={`flex-1 rounded-md border py-1 text-[10.5px] font-bold capitalize ${
                                  s.assignment === a
                                    ? 'border-cyan-400 bg-cyan-500/25 text-white'
                                    : 'border-slate-700 bg-slate-900 text-slate-400'
                                }`}
                              >
                                {a === 'rd' ? 'Brain Lab' : a}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => props.onScientistPolicy(s.id, 'publish_open')}
                              className="flex-1 rounded-md border border-emerald-400/40 bg-emerald-500/15 py-1 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                            >
                              Publish Paper (+Grant)
                            </button>
                            <button
                              type="button"
                              onClick={() => props.onScientistPolicy(s.id, 'classify_secret')}
                              className="flex-1 rounded-md border border-violet-400/40 bg-violet-500/15 py-1 text-[10.5px] font-bold text-violet-200 hover:bg-violet-500/25"
                            >
                              Classify Secret (+R&amp;D)
                            </button>
                            {s.poachAlertActive && (
                              <button
                                type="button"
                                onClick={() => props.onScientistPolicy(s.id, 'counter_offer')}
                                className="rounded-md border border-rose-400 bg-rose-600 px-2 py-1 text-[10.5px] font-bold text-white"
                              >
                                Counter Poach!
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {state.characters.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/75 p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow"
                          style={{ backgroundColor: ch.avatarColor }}
                        >
                          {ch.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-sm font-extrabold text-white">
                              {ch.name}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-bold text-cyan-300">
                              {ch.archetype}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-400">
                            {ch.title} · {ch.orgLabel} · {ch.traits.join(' / ')}
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 italic text-[11px] text-slate-300">“{ch.callout}”</p>
                      <div className="mt-2 flex gap-3 font-mono text-[10px]">
                        <span className={ch.affinity >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          Affinity {ch.affinity}
                        </span>
                        <span className="text-amber-300">Leverage {ch.leverage}</span>
                        <span className="text-cyan-300">Loyalty {ch.loyalty}</span>
                      </div>
                      <div className="mt-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => props.onInteractChar(ch.id, 'build_rapport')}
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-800 py-1 text-[10.5px] font-bold text-slate-200 hover:border-cyan-400"
                        >
                          Summit (-$12M)
                        </button>
                        <button
                          type="button"
                          disabled={ch.leverage < 25}
                          onClick={() => props.onInteractChar(ch.id, 'cash_favor')}
                          className="flex-1 rounded-lg border border-amber-400/45 bg-amber-500/15 py-1 text-[10.5px] font-bold text-amber-200 disabled:opacity-35"
                        >
                          Cash Favor (25)
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onInteractChar(ch.id, 'loyalty_check')}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10.5px] font-bold text-slate-300 hover:border-emerald-400"
                        >
                          Vet (-$10M)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 3: SILICON & SKUs (DIE BINNING) ==================== */}
          {tab === 'silicon' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Architecture Tape-Out Designer */}
              <div className="rounded-xl border border-cyan-400/35 bg-slate-900/80 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      Tape Out New Silicon SKU (-${tapeOutCostM}M)
                    </div>
                    <div className="text-[11px] text-cyan-300">
                      Live Die Binning &amp; Bottleneck Inspector on active node ({state.activeNode})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenFabipedia('m7_thermal_throttling')}
                    className="flex items-center gap-1 text-xs text-cyan-300 hover:underline"
                  >
                    <HelpCircle className="h-3.5 w-3.5" /> Thermals?
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {COMPUTE_CLASS_LIST.map((cc) => {
                    const locked =
                      (cc.requiresTechId && !state.unlockedTechs.includes(cc.requiresTechId)) ||
                      (cc.requiresSpaceTech && !state.unlockedTechs.includes('space_leo_sat')) ||
                      (cc.requiresDefenseTier && state.defenseTier < cc.requiresDefenseTier);
                    return (
                      <button
                        key={cc.id}
                        type="button"
                        onClick={() => {
                          setSkuClass(cc.id);
                          setSkuLayout(cc.defaultLayout);
                          setSkuMem(cc.defaultMemory);
                        }}
                        className={`rounded-lg border p-2 text-left text-xs transition ${
                          skuClass === cc.id
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300'
                        } ${locked ? 'opacity-70' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span className="truncate">{cc.nickname}</span>
                          {cc.requiresTechId && (
                            <span className="shrink-0 rounded bg-fuchsia-500/20 px-1 py-0.2 font-mono text-[8.5px] text-fuchsia-200">
                              {locked ? 'LOCKED' : 'EXP1'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {cc.baseDieAreaMm2}mm² · {cc.defaultTdpWatts}W
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] uppercase text-slate-400">Codename</label>
                    <input
                      type="text"
                      value={skuName}
                      onChange={(e) => setSkuName(e.target.value)}
                      placeholder={`${previewClassSpec.defaultCodenamePrefix} 900`}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400">Packaging Layout</label>
                    <select
                      value={skuLayout}
                      onChange={(e) => setSkuLayout(e.target.value as PackagingLayout)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="monolithic">Monolithic Die</option>
                      <option value="interposer_2_5d">2.5D Interposer (-22% area risk)</option>
                      <option value="chiplet_3d">3D Hybrid Chiplet (-42% area risk)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400">Memory Tier</label>
                    <select
                      value={skuMem}
                      onChange={(e) => setSkuMem(e.target.value as MemoryTier)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="gddr_class">GDDR7-Class</option>
                      <option value="hbm3e_class">HBM3e-Class Stack</option>
                      <option value="hbm4_class">HBM4-Class Ultra Stack</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400">
                      Clock / TDP Boost ({skuClockBoost >= 0 ? `+${skuClockBoost}` : skuClockBoost}%)
                    </label>
                    <input
                      type="range"
                      min={-15}
                      max={30}
                      step={5}
                      value={skuClockBoost}
                      onChange={(e) => setSkuClockBoost(Number(e.target.value))}
                      className="mt-2 w-full accent-amber-400"
                    />
                  </div>
                </div>

                {/* Silicon Empire-Inspired Instant Bottleneck Inspector & Pre-Launch Press Verdict */}
                <div
                  className={`rounded-xl border p-2.5 text-xs ${
                    previewPress.thermalThrottlePct >= 14
                      ? 'border-rose-500/60 bg-rose-950/35'
                      : previewPress.driverReadinessPct < 70
                        ? 'border-amber-400/55 bg-amber-950/30'
                        : 'border-emerald-400/45 bg-emerald-950/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-white">
                      Bottleneck Inspector · Est. {previewPress.outletName}:{' '}
                      <span className="font-mono text-amber-300">{previewPress.overallScore}/10</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenFabipedia('m7_driver_ecosystem')}
                      className="text-[10px] text-cyan-300 hover:underline"
                    >
                      Drivers?
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-100">{previewPress.bottleneckVerdict}</p>
                  <div className="mt-1.5 grid grid-cols-4 gap-1 font-mono text-[9.5px] text-slate-300">
                    <span>Speed {previewPress.speedScore}</span>
                    <span className={previewPress.thermalThrottlePct > 0 ? 'text-rose-300 font-bold' : 'text-emerald-300'}>
                      Cool {previewPress.thermalScore}
                    </span>
                    <span className="text-cyan-300">Drv {previewPress.driverReadinessPct}%</span>
                    <span>Val {previewPress.valueScore}</span>
                  </div>
                </div>

                {/* Live 4-Tier Die Binning Matrix Preview */}
                <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5">
                  <div className="mb-1.5 flex justify-between text-[10px] font-bold uppercase text-slate-400">
                    <span>Projected Die-Binning Harvest</span>
                    <span className="font-mono text-emerald-300">
                      {100 - previewBin.scrapPct}% Usable Silicon
                    </span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="bg-emerald-400" style={{ width: `${previewBin.flagshipPct}%` }} title="Flagship 100%" />
                    <div className="bg-cyan-400" style={{ width: `${previewBin.proPct}%` }} title="Pro 85%" />
                    <div className="bg-amber-400" style={{ width: `${previewBin.mainstreamPct}%` }} title="Mainstream 65%" />
                    <div className="bg-orange-400" style={{ width: `${previewBin.budgetPct}%` }} title="Budget 45%" />
                    <div className="bg-rose-600/80" style={{ width: `${previewBin.scrapPct}%` }} title="Scrap" />
                  </div>
                  <div className="mt-1.5 grid grid-cols-5 text-center font-mono text-[9.5px]">
                    <span className="text-emerald-300">100%: {previewBin.flagshipPct}%</span>
                    <span className="text-cyan-300">85%: {previewBin.proPct}%</span>
                    <span className="text-amber-300">65%: {previewBin.mainstreamPct}%</span>
                    <span className="text-orange-300">45%: {previewBin.budgetPct}%</span>
                    <span className="text-rose-400">Scrap: {previewBin.scrapPct}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                    <span>MSRP {Math.round(skuMsrp * 100)}%</span>
                    <input
                      type="range"
                      aria-label="MSRP Pricing Multiplier"
                      min={0.8}
                      max={1.35}
                      step={0.05}
                      value={skuMsrp}
                      onChange={(e) => setSkuMsrp(Number(e.target.value))}
                      className="w-16 accent-cyan-400"
                    />
                  </div>
                  <select
                    value={skuAlloc}
                    onChange={(e) => setSkuAlloc(e.target.value as AllocationTarget)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                  >
                    <option value="cloud">Alloc: Cloud</option>
                    <option value="consumer">Alloc: Consumer</option>
                    <option value="defense">Alloc: Defense</option>
                    <option value="space">Alloc: Space</option>
                    <option value="export">Alloc: Export</option>
                  </select>
                  <button
                    type="button"
                    disabled={state.cashM < tapeOutCostM}
                    onClick={() => {
                      props.onLaunchSku({
                        computeClass: skuClass,
                        codename: skuName,
                        tdpWatts: previewClassSpec.defaultTdpWatts,
                        clockBoostPct: skuClockBoost,
                        layout: skuLayout,
                        memoryTier: skuMem,
                        msrpMultiplier: skuMsrp,
                        allocation: skuAlloc,
                      });
                      setSkuName('');
                    }}
                    className="flex-1 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-600 to-indigo-600 py-2 text-xs font-extrabold text-white hover:brightness-110 disabled:opacity-40"
                  >
                    Tape Out (-${tapeOutCostM}M)
                  </button>
                </div>
              </div>

              {/* Active SKU Lineup */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Active Silicon Portfolio ({state.skus.filter((s) => s.active).length} active)
                </div>
                {state.skus.map((sku) => (
                  <div
                    key={sku.id}
                    className={`rounded-xl border p-3 ${
                      sku.active
                        ? 'border-slate-700 bg-slate-900/80'
                        : 'border-slate-800 bg-slate-950/50 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-extrabold text-white">
                          {sku.architecture.codename}
                        </span>{' '}
                        <span className="font-mono text-[10px] text-violet-300">
                          {sku.architecture.nodeTier} · {sku.architecture.layout.replace('_', ' ')}
                        </span>
                        {sku.benchmarkCrown && (
                          <span className="ml-1.5 rounded-full bg-amber-500/25 px-2 py-0.5 text-[9.5px] font-bold text-amber-300">
                            BENCHMARK CROWN
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => props.onToggleSkuActive(sku.id, !sku.active)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] font-bold text-slate-300"
                      >
                        {sku.active ? 'Retire' : 'Resume'}
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[10px]">
                      <span className="text-emerald-300">Rev: +${sku.quarterlyRevenueM}M/q</span>
                      <span className="text-cyan-300">Phase: {sku.marketPhase.replace('_', ' ')}</span>
                      <span className="text-amber-200">
                        Flagship {sku.binSplit.flagshipPct}% / Harvest {100 - sku.binSplit.scrapPct}%
                      </span>
                    </div>
                    {sku.pressReview && (
                      <div className="mt-1.5 rounded-lg bg-slate-950/75 px-2.5 py-1.5 text-[10.5px] text-slate-200">
                        <strong className="text-amber-300">
                          {sku.pressReview.outletName} {sku.pressReview.overallScore}/10:
                        </strong>{' '}
                        {sku.pressReview.bottleneckVerdict}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: SUPPLY CHAIN & LOGISTICS ==================== */}
          {tab === 'supply' && (
            <div className="space-y-4">
              {/* Freight Lanes + ESD Pods */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                    Physical Freight Transit Lanes &amp; FOUP Pods
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenFabipedia('m4_logistics_lanes')}
                    className="flex items-center gap-1 text-xs text-cyan-300 hover:underline"
                  >
                    <HelpCircle className="h-3.5 w-3.5" /> Logistics
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {Object.values(TRANSIT_LANES).map((lane) => {
                    const active = state.logistics.activeLane === lane.id;
                    return (
                      <button
                        key={lane.id}
                        type="button"
                        onClick={() => props.onSetTransitLane(lane.id as TransitLaneId)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>{lane.nickname}</span>
                          <span className="font-mono text-[10px] text-amber-300">
                            ${lane.costPerQuarterM}M/q
                          </span>
                        </div>
                        <p className="mt-1 text-[10.5px] text-slate-400">{lane.summary}</p>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Package className="h-4 w-4 text-cyan-300" />
                    FOUP Nitrogen &amp; ESD Shielding:{' '}
                    <strong className="font-mono text-emerald-300">
                      Tier {state.logistics.esdCleanroomPackagingTier} / 3
                    </strong>
                  </span>
                  <button
                    type="button"
                    disabled={state.logistics.esdCleanroomPackagingTier >= 3}
                    onClick={props.onUpgradeEsd}
                    className="rounded-lg border border-cyan-400/50 bg-cyan-600/30 px-3 py-1 text-xs font-bold text-cyan-100 disabled:opacity-40"
                  >
                    {state.logistics.esdCleanroomPackagingTier >= 3
                      ? 'Max Tier'
                      : `Upgrade Pods ($${state.logistics.esdCleanroomPackagingTier === 1 ? 22 : 36}M)`}
                  </button>
                </div>
              </div>

              {/* 8 Upstream Critical Materials */}
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {state.supplyChain.map((mat) => {
                  const sup =
                    mat.suppliers.find((s) => s.id === mat.activeSupplierId) ?? mat.suppliers[0]!;
                  return (
                    <div
                      key={mat.id}
                      className={`rounded-xl border p-3 ${
                        mat.disruptedQuarters > 0 && mat.stockpileQuarters === 0
                          ? 'border-rose-500/60 bg-rose-950/35'
                          : mat.verticalIntegrated
                            ? 'border-emerald-400/45 bg-emerald-950/20'
                            : 'border-slate-800 bg-slate-900/75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">
                            {mat.name}{' '}
                            <span className="font-normal text-cyan-300">(“{mat.nickname}”)</span>
                          </div>
                          <div className="text-[10.5px] text-slate-400">
                            Supplier: {sup.name} · Purity {Math.round(sup.purityGrade * 100)}% · Stockpile:{' '}
                            <strong className="font-mono text-amber-300">{mat.stockpileQuarters}q</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenFabipedia(mat.fabipediaId)}
                          className="text-slate-400 hover:text-cyan-300"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => props.onManageMaterial(mat.id, 'switch_supplier')}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-cyan-400"
                        >
                          Switch Vendor
                        </button>
                        <button
                          type="button"
                          disabled={mat.dualSourced}
                          onClick={() => props.onManageMaterial(mat.id, 'dual_source')}
                          className="rounded border border-cyan-400/45 bg-cyan-500/15 px-2 py-1 text-[10px] font-bold text-cyan-200 disabled:opacity-40"
                        >
                          {mat.dualSourced ? 'Dual-Sourced' : 'Dual-Source ($16M)'}
                        </button>
                        <button
                          type="button"
                          disabled={mat.stockpileQuarters >= 6}
                          onClick={() => props.onManageMaterial(mat.id, 'stockpile')}
                          className="rounded border border-amber-400/45 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-amber-200 disabled:opacity-40"
                        >
                          +2q Buffer ($12M)
                        </button>
                        <button
                          type="button"
                          disabled={mat.verticalIntegrated}
                          onClick={() => props.onManageMaterial(mat.id, 'vertical_integrate')}
                          className="rounded border border-emerald-400/45 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-200 disabled:opacity-40"
                        >
                          {mat.verticalIntegrated ? 'Integrated' : 'Integrate ($58M)'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 5: COVERT OPS & BACKROOM DEALS ==================== */}
          {tab === 'ops' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Espionage & Counter-Intel */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      Covert Ops &amp; Counter-Intel
                    </div>
                    <div className="text-[11px] text-violet-300">
                      Suspicion / Heat: <strong className="font-mono">{Math.round(state.suspicion)}/100</strong>
                      {state.honeytrapQuarters > 0 && ` · Honeytrap Shield (${state.honeytrapQuarters}q)`}
                    </div>
                  </div>
                  <select
                    value={selectedCorpTarget}
                    onChange={(e) => setSelectedCorpTarget(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                  >
                    {state.corps
                      .filter((c) => !c.acquiredByPlayer)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          Target: {c.name}
                        </option>
                      ))}
                  </select>
                </div>

                {COVERT_OP_LIST.map((op) => {
                  const riskPct = Math.round(
                    Math.min(92, (op.baseDetectionRisk + (state.suspicion / 100) * 0.45) * 100),
                  );
                  return (
                    <div
                      key={op.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/75 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">
                            {op.name} <span className="text-violet-300">(“{op.nickname}”)</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-300">{op.summary}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenFabipedia(op.fabipediaId)}
                          className="text-slate-400 hover:text-cyan-300"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-mono text-[10px] text-amber-300">
                          {op.baseDetectionRisk === 0 ? '0% Risk (Defensive)' : `Detection Risk: ~${riskPct}%`}
                        </span>
                        <button
                          type="button"
                          disabled={state.cashM < op.costM}
                          onClick={() => props.onCovertOp(op.id, selectedCorpTarget)}
                          className="rounded-lg border border-violet-400/50 bg-violet-600/70 px-3 py-1 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-40"
                        >
                          Run (-${op.costM}M)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Backroom Shadow Deals */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      Backroom Deals &amp; Shadow Diplomacy
                    </div>
                    <div className="text-[11px] text-amber-300">
                      Audit Exposure: <strong className="font-mono">{Math.round(state.auditHeat)}/100</strong>{' '}
                      · Thresholds: <span className="font-mono text-[10px] text-slate-300">30 Flag · 58 Tribunal · 85 Subpoena</span>
                    </div>
                    <div className="relative mt-1 h-2 w-56 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full ${state.auditHeat >= 58 ? 'bg-rose-500' : state.auditHeat >= 30 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                        style={{ width: `${Math.min(100, Math.max(2, state.auditHeat))}%` }}
                      />
                      <span className="absolute top-0 bottom-0 left-[30%] w-px bg-slate-950/90" />
                      <span className="absolute top-0 bottom-0 left-[58%] w-px bg-white/80" />
                      <span className="absolute top-0 bottom-0 left-[85%] w-px bg-rose-200" />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenFabipedia('m4_backroom_deals')}
                    className="flex items-center gap-1 text-xs text-cyan-300 hover:underline"
                  >
                    <HelpCircle className="h-3.5 w-3.5" /> Risk Guide
                  </button>
                </div>

                {BACKROOM_DEAL_LIST.map((deal) => (
                  <div
                    key={deal.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/75 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-white">
                          {deal.name} <span className="text-amber-300">(“{deal.nickname}”)</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{deal.summary}</p>
                        <div className="mt-1 text-[10px] text-rose-300">{deal.exposureRiskNote}</div>
                      </div>
                      <button
                        type="button"
                        disabled={state.cashM < deal.costM}
                        onClick={() => props.onBackroomDeal(deal.id)}
                        className="shrink-0 rounded-lg border border-amber-400/55 bg-amber-600/70 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500 disabled:opacity-40"
                      >
                        {deal.costM > 0 ? `-$${deal.costM}M` : 'Execute'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB 6: DEFENSE & SPACE ERA ==================== */}
          {tab === 'defense_space' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Strategic Military / Trusted Foundry Track */}
              <div className="rounded-xl border border-emerald-400/35 bg-slate-900/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-emerald-300" />
                    <div>
                      <div className="text-sm font-extrabold text-white">
                        Trusted Foundry Defense Track
                      </div>
                      <div className="text-[11px] text-emerald-300">
                        Current: Tier {state.defenseTier}/3 — {curDef.name}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenFabipedia('defense_trusted_foundry')}
                    className="text-cyan-300"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-300">{curDef.summary}</p>

                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <div className="rounded-lg bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">Defense Rev</div>
                    <div className="font-bold text-emerald-300">+${curDef.quarterlyContractM}M/q</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">Tariff Shield</div>
                    <div className="font-bold text-cyan-300">+{Math.round(curDef.tariffShieldBonus * 100)}%</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2">
                    <div className="text-[10px] text-slate-400">Bloc Tension</div>
                    <div className="font-bold text-amber-300">+{curDef.tensionDriftDelta}/q</div>
                  </div>
                </div>

                {nextDef ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-xs font-bold text-white">
                      Next Tier: {nextDef.name} (“{nextDef.nickname}”)
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{nextDef.summary}</p>
                    <button
                      type="button"
                      disabled={state.cashM < nextDef.upgradeCostM || state.quarter < nextDef.minQuarter}
                      onClick={props.onUpgradeDefense}
                      className="mt-2.5 min-h-[38px] w-full rounded-lg border border-emerald-400/60 bg-emerald-600/80 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-40"
                    >
                      Upgrade to Tier {nextDef.tier} (-${nextDef.upgradeCostM}M · Min Q{nextDef.minQuarter})
                    </button>
                  </div>
                ) : (
                  <div className="rounded-lg bg-emerald-950/50 p-2.5 text-xs font-bold text-emerald-300">
                    Maximum Sovereign Defense Prime Clearance Active!
                  </div>
                )}
              </div>

              {/* Space & Orbital Compute Victory Era */}
              <div className="rounded-xl border border-sky-400/40 bg-slate-900/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Rocket className="h-5 w-5 text-sky-300" />
                    <div>
                      <div className="text-sm font-extrabold text-white">
                        Space &amp; Orbital Compute Era
                      </div>
                      <div className="text-[11px] text-sky-300">
                        Alternate Victory: {state.orbitalCoreLaunches}/{SPACE_VICTORY_LAUNCHES_REQUIRED} Orbital AI Cores at ≥{SPACE_VICTORY_MIN_YIELD}% yield
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenFabipedia('space_orbital_datacenter')}
                    className="text-cyan-300"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </button>
                </div>

                {!launchSpec.unlocked ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
                    Research <strong className="text-sky-300">LEO Satellite Silicon</strong> in the 4th branch of the Tech Tree to open orbital launch windows and unlock the 3D Orbital Starfield skybox!
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                      <div className="rounded-lg bg-slate-950/70 p-2">
                        <div className="text-[10px] text-slate-400">Launch Window</div>
                        <div className={`font-bold ${launchSpec.windowOpen ? 'text-emerald-300' : 'text-amber-300'}`}>
                          {launchSpec.windowOpen ? 'OPEN NOW' : `In ${state.launchWindowCountdown}q`}
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950/70 p-2">
                        <div className="text-[10px] text-slate-400">Reliability</div>
                        <div className="font-bold text-sky-300">
                          {Math.round(launchSpec.successProb * 100)}%
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950/70 p-2">
                        <div className="text-[10px] text-slate-400">Total Launches</div>
                        <div className="font-bold text-white">{state.orbitalLaunches}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!launchSpec.windowOpen || state.cashM < launchSpec.costM}
                      onClick={props.onLaunchOrbital}
                      className="min-h-[44px] w-full rounded-xl border border-sky-300/70 bg-gradient-to-r from-sky-600 to-indigo-600 text-xs font-extrabold text-white shadow-lg hover:brightness-110 disabled:opacity-40"
                    >
                      {launchSpec.canLaunchCore
                        ? `Launch Orbital AI Datacenter Core (-$${launchSpec.costM}M)`
                        : `Launch LEO Silicon Constellation (-$${launchSpec.costM}M)`}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Re-export helper type cleanly for App wiring
export { acceptCorpDeal };
