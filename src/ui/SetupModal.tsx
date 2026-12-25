import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileCode2,
  Flame,
  HelpCircle,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { WaferTitleWordmark } from './WaferTitleWordmark';
import { type CodeLaunchPayload, DailyLauncherCard } from './DailyLauncherCard';
import { getDailySeedChallenge } from '../sim/dailySeed';
import { MUTATOR_LIST, type MutatorId, canToggleMutators } from '../sim/mutators';
import type { PlayerMetaProfile } from '../sim/profile';
import {
  CAMPAIGN_ACTS,
  CHALLENGE_SCENARIOS,
  type CampaignOrScenarioId,
} from '../data/campaigns';
import { DIFFICULTY_LIST } from '../sim/balance';
import {
  CHALLENGE_MODE_LIST,
  type ChallengeModeId,
  formatShareableSeed,
  getDailyChallengeSpec,
} from '../sim/challenges';
import {
  DEFAULT_ENABLED_EXPANSIONS,
  EXPANSION_PACKS,
  isExpansionEnabled,
} from '../sim/expansions';
import {
  BUILTIN_EXAMPLE_MOD_PACK,
  type CustomModPack,
  validateModPackJson,
} from '../sim/mods';
import { ALL_REGION_LIST, REGION_LIST } from '../sim/regions';
import type { PersistentProfile } from '../sim/save';
import type { DifficultyId, RegionId } from '../sim/types';

interface SetupModalProps {
  hasSavedGame: boolean;
  profile: PersistentProfile;
  metaProfile: PlayerMetaProfile;
  onResumeSaved: () => void;
  onStartNew: (opts: {
    regionId: RegionId;
    difficulty: DifficultyId;
    challengeMode: ChallengeModeId;
    seedCode: string;
    scenarioId?: CampaignOrScenarioId;
    modPack?: CustomModPack | null;
    enabledExpansions?: string[];
    mutators?: MutatorId[];
  }) => void;
  onOpenFabipedia: (entryId?: string) => void;
}

export const SetupModal: React.FC<SetupModalProps> = ({
  hasSavedGame,
  profile,
  metaProfile,
  onResumeSaved,
  onStartNew,
  onOpenFabipedia,
}) => {
  const [setupTab, setSetupTab] = useState<'freeplay' | 'acts' | 'scenarios' | 'mods'>('freeplay');
  const [challengeMode, setChallengeMode] = useState<ChallengeModeId>('standard_campaign');
  const [regionId, setRegionId] = useState<RegionId>('atlantic-corridor');
  const [difficulty, setDifficulty] = useState<DifficultyId>('standard');
  const [seedCode, setSeedCode] = useState<string>(() =>
    formatShareableSeed(Math.floor(Date.now() % 100000)),
  );
  const [modJsonInput, setModJsonInput] = useState('');
  const [modError, setModError] = useState<string | null>(null);
  const [enabledExpansions, setEnabledExpansions] = useState<string[]>([
    ...DEFAULT_ENABLED_EXPANSIONS,
  ]);

  const frontierEnabled = isExpansionEnabled(enabledExpansions, 'exp1_frontier_horizons');
  const visibleRegions = frontierEnabled ? ALL_REGION_LIST : REGION_LIST;
  const visibleActs = CAMPAIGN_ACTS.filter(
    (a) => !a.expansionId || isExpansionEnabled(enabledExpansions, a.expansionId),
  );
  const visibleScenarios = CHALLENGE_SCENARIOS.filter(
    (s) => !s.expansionId || isExpansionEnabled(enabledExpansions, s.expansionId),
  );

  const toggleExpansion = (packId: string) => {
    if (packId === 'core_v1') return;
    setEnabledExpansions((prev) => {
      const has = prev.includes(packId);
      const next = has ? prev.filter((id) => id !== packId) : [...prev, packId];
      if (has && (regionId === 'alpine-quantum' || regionId === 'lunar-ridge')) {
        setRegionId('pacific-island');
      }
      return next;
    });
  };

  const daily = getDailyChallengeSpec();
  const dailySeed = getDailySeedChallenge();
  void profile;
  const [mutators, setMutators] = useState<MutatorId[]>([]);
  const mutatorsUnlocked = canToggleMutators(difficulty, metaProfile.gamesWon);
  const toggleMutator = (id: MutatorId) =>
    setMutators((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  const launchFromCode = (p: CodeLaunchPayload) =>
    onStartNew({
      regionId: p.regionId,
      difficulty: p.difficulty,
      challengeMode: 'standard_campaign',
      seedCode: p.seedCode,
      enabledExpansions,
      mutators: p.mutators,
    });

  const randomizeSeed = () => {
    const next = formatShareableSeed(Math.floor(Math.random() * 999999));
    setSeedCode(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/85 p-3 backdrop-blur-md sm:p-6">
      <div className="w-full max-w-4xl max-h-[94dvh] overflow-y-auto rounded-2xl border border-cyan-400/35 bg-[#0b1322] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.8)] sm:p-6">
        {/* Hero Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="min-w-0 flex-1">
            <h1 className="sr-only">WAFER STATE</h1>
            <WaferTitleWordmark variant="hero" />
            <p className="mt-2 text-xs text-slate-300 sm:text-sm">
              Build a coupled 3D megafab metropolis, master real Murphy–Poisson yield physics, and reach{' '}
              <strong className="text-cyan-300">2nm / 1.4nm / 0.7nm Frontier</strong> at{' '}
              <strong className="text-emerald-300">≥75% yield</strong> &amp;{' '}
              <strong className="text-amber-300">≥35% global share</strong>.
            </p>
          </div>

          {hasSavedGame && (
            <button
              type="button"
              onClick={onResumeSaved}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30"
            >
              <Play className="h-4 w-4" />
              Resume Saved Campus
            </button>
          )}
        </div>

        {/* Top-Level Mode Tabs: Freeplay / Story Campaign / Scenarios / Expansions & Mods */}
        <div className="mt-4 flex gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-800 pb-2.5">
          {[
            { id: 'freeplay', label: 'Freeplay & Daily', icon: Sparkles },
            { id: 'acts', label: `Story Campaign (${visibleActs.length} Acts)`, icon: BookOpen },
            { id: 'scenarios', label: `${visibleScenarios.length} Challenge Scenarios`, icon: Trophy },
            { id: 'mods', label: 'Expansions & JSON Mods', icon: FileCode2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSetupTab(t.id as typeof setupTab)}
                className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                  setupTab === t.id
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 5-ACT STORY CAMPAIGN TAB */}
        {setupTab === 'acts' && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {visibleActs.map((act) => (
              <div
                key={act.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                  act.expansionId === 'exp1_frontier_horizons'
                    ? 'border-violet-400/45 bg-violet-950/20'
                    : 'border-cyan-400/35 bg-slate-900/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                      ACT {act.actNumber} · {act.quartersLimit} QTRS
                    </span>
                    {act.expansionId === 'exp1_frontier_horizons' && (
                      <span className="rounded-full bg-violet-500/25 px-2 py-0.5 font-mono text-[9.5px] font-extrabold text-violet-200">
                        EXPANSION 1
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-white">{act.title}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{act.briefing}</p>
                  <ul className="mt-2 space-y-1 text-[10.5px] text-emerald-300">
                    {act.objectivesSummary.map((o) => (
                      <li key={o}>• {o}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartNew({
                      regionId: act.regionId,
                      difficulty: act.difficulty,
                      challengeMode: 'standard_campaign',
                      seedCode: act.defaultSeedCode,
                      scenarioId: act.id,
                      enabledExpansions,
                    })
                  }
                  className="mt-3 min-h-[40px] w-full rounded-xl border border-cyan-300/60 bg-gradient-to-r from-cyan-600 to-sky-600 text-xs font-extrabold text-white hover:brightness-110"
                >
                  Launch Act {act.actNumber}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* CHALLENGE SCENARIOS TAB */}
        {setupTab === 'scenarios' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {visibleScenarios.map((sc) => (
              <div
                key={sc.id}
                className="flex flex-col justify-between rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {sc.title}{' '}
                      {sc.expansionId === 'exp1_frontier_horizons' && (
                        <span className="ml-1 rounded bg-violet-500/25 px-1.5 py-0.5 font-mono text-[9px] text-violet-200">
                          EXP 1
                        </span>
                      )}
                    </span>
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                      {sc.quartersLimit}Q · Gold {sc.medals.goldScore}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{sc.briefing}</p>
                  <div className="mt-2 text-[10.5px] text-cyan-300">
                    {sc.objectivesSummary.join(' · ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onStartNew({
                      regionId: sc.regionId,
                      difficulty: sc.difficulty,
                      challengeMode: 'standard_campaign',
                      seedCode: sc.defaultSeedCode,
                      scenarioId: sc.id,
                      enabledExpansions,
                    })
                  }
                  className="mt-3 min-h-[38px] w-full rounded-lg border border-amber-400/50 bg-amber-600/75 text-xs font-bold text-white hover:bg-amber-500"
                >
                  Play Scenario
                </button>
              </div>
            ))}
          </div>
        )}

        {/* EXPANSION PACK MANAGER + SAFE SANDBOXED JSON MOD LOADER TAB */}
        {setupTab === 'mods' && (
          <div className="mt-4 space-y-4">
            {/* Modular Expansion Pack Registry */}
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {EXPANSION_PACKS.map((pack) => {
                const active = enabledExpansions.includes(pack.id);
                return (
                  <div
                    key={pack.id}
                    className={`rounded-xl border p-3.5 ${
                      active
                        ? 'border-cyan-400/50 bg-cyan-950/20'
                        : 'border-slate-800 bg-slate-900/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-violet-500/20 px-2 py-0.5 font-mono text-[9.5px] font-extrabold text-violet-200">
                          {pack.eraBadge} · v{pack.version}
                        </span>
                        <h3 className="mt-1.5 text-sm font-extrabold text-white">{pack.title}</h3>
                        <p className="text-[11px] text-cyan-300">{pack.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        disabled={pack.lockedCore}
                        onClick={() => toggleExpansion(pack.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
                          active
                            ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-600 bg-slate-800 text-slate-300'
                        } disabled:opacity-70`}
                      >
                        {pack.lockedCore ? 'Core Active' : active ? 'Enabled' : 'Enable'}
                      </button>
                    </div>
                    <ul className="mt-2 space-y-0.5 text-[10.5px] text-slate-300">
                      {pack.highlights.map((h) => (
                        <li key={h}>• {h}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

          <div className="space-y-3 rounded-xl border border-violet-400/35 bg-slate-900/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Safe Sandboxed JSON Mod &amp; Scenario Loader
                </h3>
                <p className="text-xs text-slate-300">
                  Zero eval, zero external URLs, strict runtime schema validation. See <code>docs/MODDING.md</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModError(null);
                  onStartNew({
                    regionId: BUILTIN_EXAMPLE_MOD_PACK.scenario!.regionId,
                    difficulty: BUILTIN_EXAMPLE_MOD_PACK.scenario!.difficulty,
                    challengeMode: 'standard_campaign',
                    seedCode: BUILTIN_EXAMPLE_MOD_PACK.scenario!.seedCode,
                    modPack: BUILTIN_EXAMPLE_MOD_PACK,
                    enabledExpansions,
                  });
                }}
                className="min-h-[38px] rounded-lg border border-emerald-400/55 bg-emerald-600/80 px-3 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                Load Built-In “Arctic AI Supercycle” Mod
              </button>
            </div>
            <textarea
              rows={5}
              value={modJsonInput}
              onChange={(e) => setModJsonInput(e.target.value)}
              placeholder='Paste custom JSON mod pack here (e.g. docs/examples/example_scenario.json)...'
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-cyan-100 focus:border-cyan-400 focus:outline-none"
            />
            {modError && (
              <div className="rounded-lg border border-rose-500/50 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                {modError}
              </div>
            )}
            <button
              type="button"
              disabled={!modJsonInput.trim()}
              onClick={() => {
                const res = validateModPackJson(modJsonInput);
                if (!res.ok) {
                  setModError(res.errors.join(' '));
                  return;
                }
                setModError(null);
                onStartNew({
                  regionId: res.pack.scenario?.regionId ?? 'pacific-island',
                  difficulty: res.pack.scenario?.difficulty ?? 'standard',
                  challengeMode: 'standard_campaign',
                  seedCode: res.pack.scenario?.seedCode ?? 'MOD-CUSTOM-01',
                  modPack: res.pack,
                  enabledExpansions,
                });
              }}
              className="min-h-[42px] w-full rounded-xl border border-violet-400/60 bg-violet-600/80 text-xs font-extrabold text-white hover:bg-violet-500 disabled:opacity-40"
            >
              Validate &amp; Launch Custom JSON Pack
            </button>
          </div>
          </div>
        )}

        {/* FREEPLAY & DAILY TAB */}
        {setupTab === 'freeplay' && (
          <>
        {/* Challenge Mode Selector */}
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            1. Select Mode
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {CHALLENGE_MODE_LIST.map((mode) => {
              const active = challengeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setChallengeMode(mode.id)}
                  className={`flex flex-col rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
                      : 'border-slate-700/70 bg-slate-900/70 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-white">
                      {mode.id === 'daily_challenge' ? (
                        <Calendar className="h-4 w-4 text-amber-300" />
                      ) : mode.id === 'ironman_embargo' ? (
                        <Flame className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Sparkles className="h-4 w-4 text-cyan-300" />
                      )}
                      {mode.name}
                    </span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                      {mode.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {mode.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Challenge Banner OR Region + Difficulty Picker */}
        {challengeMode === 'daily_challenge' ? (
          <DailyLauncherCard spec={dailySeed} history={metaProfile.dailyHistory} onLaunchCode={launchFromCode} />
        ) : (
          <>
            {/* 4 Regions */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  2. Choose Founding Semiconductor Corridor
                </span>
                {challengeMode === 'ironman_embargo' && (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5" /> Ironman: Tension starts at 65 + permanent tariffs
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {visibleRegions.map((r) => {
                  const selected = regionId === r.id;
                  return (
                    <div
                      key={r.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setRegionId(r.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setRegionId(r.id);
                        }
                      }}
                      className={`cursor-pointer rounded-xl border p-3.5 transition ${
                        selected
                          ? 'border-cyan-400 bg-slate-800/95 shadow-[0_0_22px_rgba(34,211,238,0.18)]'
                          : 'border-slate-700/70 bg-slate-900/70 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white">{r.name}</span>
                            {r.recommendedFirstRun && (
                              <span className="rounded-full border border-emerald-400/60 bg-emerald-500/20 px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase tracking-wide text-emerald-200">
                                ★ Recommended First Run
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-cyan-300">{r.tagline}</div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenFabipedia(r.fabipediaId);
                          }}
                          title="Read in Fabipedia"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-600/80 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
                        >
                          <HelpCircle className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-300">{r.shortBlurb}</p>
                      <div className="mt-2 space-y-0.5 text-[11px]">
                        {r.strengths.map((s) => (
                          <div key={s} className="text-emerald-300">
                            + {s}
                          </div>
                        ))}
                        {r.hazards.map((h) => (
                          <div key={h} className="text-amber-300">
                            − {h}
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 border-t border-slate-700/60 pt-1.5 font-mono text-[10px] text-slate-400">
                        {r.startingGrantText} · Start Tension {r.startingTension}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Vibe + Shareable Seed */}
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="md:col-span-2">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  3. Difficulty Vibe
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {DIFFICULTY_LIST.map((d) => {
                    const active = difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDifficulty(d.id)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/15 text-white'
                            : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="text-xs font-bold">{d.name}</div>
                        <div className="mt-0.5 text-[10px] leading-snug text-slate-400">
                          {d.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Shareable Seed Code
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={seedCode}
                    onChange={(e) => setSeedCode(e.target.value.toUpperCase().slice(0, 24))}
                    aria-label="Campaign Seed Code"
                    placeholder="WFR-2026-A7"
                    className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={randomizeSeed}
                    title="New Random Seed"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-slate-400">
                  Share this code so friends face identical events.
                </p>
              </div>
            </div>
          </>
        )}

        {/* Run Mutators (unlocked after first win, or freely in Cozy Sandbox) */}
        {challengeMode !== 'daily_challenge' && (
          <div aria-label="Run Mutators" className="mt-4 rounded-xl border border-violet-400/35 bg-slate-900/70 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-widest text-violet-300">
              <span>Optional Run Mutators</span>
              <span className="font-mono text-[10px] normal-case text-slate-400">
                {mutatorsUnlocked
                  ? 'Unlocked'
                  : 'Win once or pick Cozy difficulty to unlock'}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {MUTATOR_LIST.map((m) => {
                const on = mutatorsUnlocked && mutators.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!mutatorsUnlocked}
                    aria-pressed={on}
                    aria-label={`Mutator ${m.name}${m.leaderboardExcluded ? ' (leaderboard excluded)' : ''}`}
                    onClick={() => toggleMutator(m.id)}
                    className={`rounded-lg border p-2 text-left text-[11px] transition disabled:opacity-45 ${
                      on
                        ? 'border-violet-400 bg-violet-500/20 text-white'
                        : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-bold">
                      {m.shapeMarker} {m.name} {on ? '· ON' : ''}
                    </div>
                    <div className="mt-0.5 text-[10px] leading-snug text-slate-400">{m.tagline}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Friendly 15-Second Primer + Launch CTA */}
        <div className="mt-5 flex flex-col items-stretch justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 sm:flex-row sm:items-center">
          <div className="text-[11px] leading-relaxed text-slate-300">
            <strong className="text-white">New to chipmaking?</strong> No jargon required! Every building has a friendly nickname (<em>Laser Printer</em>, <em>Chip Spa</em>, <em>Mega Fan</em>), Dr. Maya Lin coaches your first move, and any <strong className="text-cyan-300">?</strong> opens the collectible <strong>Fabipedia</strong>.
          </div>
          <button
            type="button"
            onClick={() =>
              onStartNew({
                regionId: challengeMode === 'daily_challenge' ? daily.regionId : regionId,
                difficulty: challengeMode === 'daily_challenge' ? daily.difficulty : difficulty,
                challengeMode,
                seedCode: challengeMode === 'daily_challenge' ? daily.seedCode : formatShareableSeed(seedCode),
                enabledExpansions,
                mutators:
                  challengeMode === 'daily_challenge'
                    ? undefined
                    : mutatorsUnlocked
                      ? mutators
                      : [],
              })
            }
            className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-[0_0_28px_rgba(34,211,238,0.3)] transition hover:brightness-110 active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            Commission Megafab
          </button>
        </div>
          </>
        )}
      </div>
    </div>
  );
};
