import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, BookOpen, Box, Camera, Download, Eye, Flame, Grid2x2 } from 'lucide-react';
import { type AudioVolumes, soundEngine } from './audio/soundEngine';
import type { CampaignOrScenarioId } from './data/campaigns';
import { FABIPEDIA_BY_ID } from './data/fabipedia';
import type { LocaleId } from './i18n';
import { Campus2D } from './render/Campus2D';
import { Campus3D, type CameraPreset, type QualityPreset } from './render3d/Campus3D';
import { ACHIEVEMENT_BY_ID } from './sim/achievements';
import { getAdvisorTip, getGuidedOnboardingStep } from './sim/advisor';
import { executeBackroomDeal } from './sim/backroom';
import { BUILDING_LIST } from './sim/buildings';
import type { ChallengeModeId } from './sim/challenges';
import { interactWithCharacter } from './sim/characters';
import { acceptCorpDeal } from './sim/corps';
import { launchOrbitalPayload, upgradeDefenseTier } from './sim/defense_space';
import {
  acceptContractAction,
  advanceMultipleQuarters,
  advanceQuarter,
  advanceUntilAlert,
  createInitialState,
  declineContractAction,
  demolishBuilding,
  enableEndlessMode,
  evaluateCampus,
  placeBuilding,
  researchTech,
  resolveEvent,
  resolveStoryBeat,
  selectActiveNode,
  takeEmergencyBridgeLoan,
  upgradeBuilding,
} from './sim/engine';
import { executeCovertOp } from './sim/espionage';
import {
  SHARED_KERNEL_BUFFER,
  decodeBinaryBase64,
  decodeBinarySnapshot,
  encodeBinaryBase64,
  encodeBinarySnapshot,
} from './sim/kernel';
import { setTransitLane, upgradeEsdPackaging } from './sim/logistics';
import { buyCorpStake, defendHostileBid, launchHostileTakeover, sellCorpStake } from './sim/ma';
import type { CustomModPack } from './sim/mods';
import {
  type PersistentProfile,
  computeStateHash,
  deserializeSave,
  loadBackupFromStorage,
  loadProfileFromStorage,
  loadSaveFromStorage,
  saveToStorage,
  serializeSave,
} from './sim/save';
import {
  CLEANROOM_THEMES,
  type BannerEmblemId,
  type CleanroomThemeId,
  type PlayerMetaProfile,
  getDirectorRankInfo,
  loadMetaProfileFromStorage,
  recordQuizMastery,
  saveMetaProfileToStorage,
  selectProfileCosmetics,
  syncMetaProfileWithState,
} from './sim/profile';
import type { MutatorId, NemesisCounterTarget } from './sim/mutators';
import { assignScientist, recruitScientist, scientistPaperPolicy } from './sim/scientists';
import { launchNewSku, updateSkuSettings } from './sim/skus';
import { manageSupplyMaterial } from './sim/supplyChain';
import type { BuildingType, DifficultyId, GameState, NodeTier, RegionId } from './sim/types';
import {
  AwardsModal,
  EndgameModal,
  SaveSettingsModal,
} from './ui/AchievementsAndSaveModals';
import { BuildDock } from './ui/BuildDock';
import { ChronicleModal } from './ui/ChronicleModal';
import { ContractPills } from './ui/ContractPills';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { EventModal } from './ui/EventModal';
import { FlowCoach } from './ui/FlowCoach';
import { NemesisBanner } from './ui/NemesisBanner';
import { QuarterTallyBanner } from './ui/QuarterTallyBanner';
import { GrandStrategyDrawer, type StrategyTabId } from './ui/GrandStrategyDrawer';
import { SetupModal } from './ui/SetupModal';
import { StoryBeatModal } from './ui/StoryBeatModal';
import { TechTreeModal } from './ui/TechTreeModal';
import { TelemetrySidebar } from './ui/TelemetrySidebar';
import { TileInspector } from './ui/TileInspector';
import { TopHud } from './ui/TopHud';
import { WorldMapModal } from './ui/WorldMapModal';
import { WorldWireBar } from './ui/WorldWireBar';
import { useGamepadControls } from './ui/useGamepadControls';

const sfx = soundEngine;

const FabipediaDrawer = lazy(() => import('./ui/FabipediaDrawer'));
const TrophyVaultModal = lazy(() => import('./ui/TrophyVaultModal'));

interface ToastBanner {
  id: string;
  kind: 'info' | 'achievement' | 'fabipedia' | 'warn';
  text: string;
}

function getSafeStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const App: React.FC = () => {
  const storage = useMemo(() => getSafeStorage(), []);

  const initialBoot = useMemo(() => {
    const saved = loadSaveFromStorage(storage);
    const prof = saved?.profile ?? loadProfileFromStorage(storage);
    const game =
      saved?.state ??
      createInitialState({
        regionId: 'pacific-island',
        difficulty: 'standard',
        seedCode: 'WFR-2026-A7',
        persistentFabipedia: prof.discoveredFabipedia,
        persistentAchievements: prof.unlockedAchievements,
      });
    return { saved, prof, game };
  }, [storage]);

  const [state, setState] = useState<GameState>(initialBoot.game);
  const [profile, setProfile] = useState<PersistentProfile>(initialBoot.prof);
  const [showSetup, setShowSetup] = useState<boolean>(!initialBoot.saved);
  const [selectedTool, setSelectedTool] = useState<BuildingType>('cleanroom_hepa');
  const [selectedTile, setSelectedTile] = useState<{ x: number; y: number } | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(initialBoot.prof.preferredViewMode);
  const [audioMuted, setAudioMuted] = useState<boolean>(initialBoot.prof.audioMuted);
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    initialBoot.prof.reducedMotionOverride ?? getSystemReducedMotion(),
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  const [techOpen, setTechOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [strategyOpen, setStrategyOpen] = useState(false);
  const [strategyTab, setStrategyTab] = useState<StrategyTabId>('corps');
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [thermalOverlay, setThermalOverlay] = useState(false);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('high');
  const [photoMode, setPhotoMode] = useState(false);
  const [captureTrigger, setCaptureTrigger] = useState(0);
  const [colorblindMode, setColorblindMode] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [textScalePct, setTextScalePct] = useState(100);
  const [locale, setLocale] = useState<LocaleId>('en');
  const [audioVolumes, setAudioVolumes] = useState<AudioVolumes>(() => ({
    ...soundEngine.getVolumes(),
    muted: initialBoot.prof.audioMuted,
  }));
  const [veteranShowAll, setVeteranShowAll] = useState(false);
  const [perfHudOpen, setPerfHudOpen] = useState(false);
  const [frameMs, setFrameMs] = useState(16.6);
  const [rollbackRing, setRollbackRing] = useState<Uint8Array[]>([]);
  const [fabOpen, setFabOpen] = useState(false);
  const [fabFocusId, setFabFocusId] = useState<string | null>(null);
  const [awardsOpen, setAwardsOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastBanner[]>([]);
  const [metaProfile, setMetaProfile] = useState<PlayerMetaProfile>(() =>
    loadMetaProfileFromStorage(storage, initialBoot.prof),
  );
  const [trophyOpen, setTrophyOpen] = useState(false);
  const [tallyVisible, setTallyVisible] = useState(false);
  const [focusTile, setFocusTile] = useState<{ x: number; y: number; seq: number } | null>(null);
  const stateRef = useRef<GameState>(initialBoot.game);
  const metaRef = useRef<PlayerMetaProfile>(metaProfile);
  const newGameFlagRef = useRef(false);
  const toastTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  stateRef.current = state;

  const accentColorHex =
    (CLEANROOM_THEMES.find((t) => t.id === metaProfile.activeTheme) ?? CLEANROOM_THEMES[0]!)
      .accentHex;
  const rankInfo = useMemo(
    () => getDirectorRankInfo(metaProfile.directorXp),
    [metaProfile.directorXp],
  );

  // Sync audio mute state
  useEffect(() => {
    sfx.setMuted(audioMuted);
  }, [audioMuted]);

  // Auto-collapse right telemetry drawer cleanly when resizing onto narrow mobile viewports
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const pushToast = useCallback((kind: ToastBanner['kind'], text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, kind, text }]);
    const timer = setTimeout(() => {
      toastTimersRef.current.delete(timer);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    toastTimersRef.current.add(timer);
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const t of timers) clearTimeout(t);
      timers.clear();
    };
  }, []);

  // Synchronous idempotent re-entrancy guard for turn advancement (rapid clicks / held Space / Enter)
  const turnLockRef = useRef(false);
  const withTurnLock = useCallback((fn: () => void) => {
    if (turnLockRef.current) return;
    turnLockRef.current = true;
    try {
      fn();
    } finally {
      requestAnimationFrame(() => {
        turnLockRef.current = false;
      });
    }
  }, []);

  // Persist auto-save & celebrate newly unlocked achievements / Fabipedia entries
  const commitState = useCallback(
    (next: GameState) => {
      const prev = stateRef.current;
      const sameRun =
        !newGameFlagRef.current &&
        prev.seedCode === next.seedCode &&
        prev.regionId === next.regionId &&
        next.quarter >= prev.quarter;
      stateRef.current = next;
      setState(next);
      setProfile((prevProf) => {
        const merged = saveToStorage(storage, next, prevProf);
        return merged;
      });

      // Milestone 9: persistent Director XP / medals sync (survives New Game & Restart)
      const synced = syncMetaProfileWithState(metaRef.current, next, {
        quartersAdvanced: sameRun ? next.quarter - prev.quarter : 0,
        buildingsBuilt: sameRun ? Math.max(0, next.buildingsConstructed - prev.buildingsConstructed) : 0,
        skusLaunched: sameRun ? Math.max(0, next.skus.length - prev.skus.length) : 0,
        contractsCompleted: sameRun
          ? Math.max(0, (next.contractsCompleted ?? 0) - (prev.contractsCompleted ?? 0))
          : 0,
        crisesResolved: sameRun ? Math.max(0, next.eventHistory.length - prev.eventHistory.length) : 0,
        orbitalLaunched: sameRun ? Math.max(0, next.orbitalLaunches - prev.orbitalLaunches) : 0,
        newGameStarted: newGameFlagRef.current,
      });
      newGameFlagRef.current = false;
      metaRef.current = synced.profile;
      setMetaProfile(synced.profile);
      saveMetaProfileToStorage(storage, synced.profile);

      if (synced.newlyEarnedMedals.length > 0) {
        sfx.play('medal_unlock');
        for (const m of synced.newlyEarnedMedals.slice(0, 2)) {
          pushToast('achievement', `Medal: ${m.title} · ${m.tier.toUpperCase()}`);
        }
      }
      if (synced.rankUpTitle) {
        pushToast('achievement', `Director Rank Up: ${synced.rankUpTitle}!`);
      }

      if (sameRun && next.quarter > prev.quarter && next.lastQuarterTally) {
        setTallyVisible(true);
        if (next.streaks && next.streaks.cleanBatch >= 2) {
          sfx.playStreakChime(next.streaks.cleanBatch);
        }
      }
      if (
        sameRun &&
        (next.rewardCueSeq ?? 0) > (prev.rewardCueSeq ?? 0) &&
        next.lastRewardCue?.kind === 'contract_complete'
      ) {
        sfx.play('contract_complete');
        pushToast('info', `Contract Complete: ${next.lastRewardCue.label}`);
      }
      if (
        sameRun &&
        next.nemesis?.leadFlipped &&
        next.nemesis.flipQuarter === next.quarter &&
        !(prev.nemesis?.leadFlipped && prev.nemesis.flipQuarter === next.quarter)
      ) {
        sfx.playNemesisStinger(next.nemesis.flipKind === 'overtake');
      }

      if (next.recentAchievements.length > 0) {
        sfx.play('achievement');
        for (const aid of next.recentAchievements) {
          const def = ACHIEVEMENT_BY_ID[aid];
          if (def) pushToast('achievement', `Milestone Unlocked: ${def.title}`);
        }
      }
      if (next.recentFabipediaUnlocks.length > 0) {
        const first = FABIPEDIA_BY_ID[next.recentFabipediaUnlocks[0]!];
        if (first) {
          pushToast('fabipedia', `Discovery Unlocked! ${first.title}`);
        }
      }
    },
    [pushToast, storage],
  );

  const advisorTip = useMemo(() => getAdvisorTip(state), [state]);
  const guidedStep = useMemo(() => getGuidedOnboardingStep(state), [state]);
  const stateHash = useMemo(() => computeStateHash(state), [state]);

  const openFabipedia = useCallback((entryId?: string) => {
    sfx.play('click');
    setFabFocusId(entryId ?? null);
    setFabOpen(true);
  }, []);

  const handleStartNew = useCallback(
    (opts: {
      regionId: RegionId;
      difficulty: DifficultyId;
      challengeMode: ChallengeModeId;
      seedCode: string;
      scenarioId?: CampaignOrScenarioId;
      modPack?: CustomModPack | null;
      enabledExpansions?: string[];
      mutators?: MutatorId[];
    }) => {
      const fresh = createInitialState({
        regionId: opts.regionId,
        difficulty: opts.difficulty,
        challengeMode: opts.challengeMode,
        seedCode: opts.seedCode,
        scenarioId: opts.scenarioId,
        modPack: opts.modPack,
        enabledExpansions: opts.enabledExpansions,
        mutators: opts.mutators,
        persistentFabipedia: profile.discoveredFabipedia,
        persistentAchievements: profile.unlockedAchievements,
      });
      setSelectedTile(null);
      setSelectedTool('cleanroom_hepa');
      setShowSetup(false);
      setSaveOpen(false);
      setTallyVisible(false);
      newGameFlagRef.current = true;
      commitState(fresh);
      sfx.play('build');
      pushToast('info', `Commissioned campus · Seed ${fresh.seedCode}`);
    },
    [commitState, profile.discoveredFabipedia, profile.unlockedAchievements, pushToast],
  );

  const handleTileClick = useCallback(
    (x: number, y: number) => {
      const live = stateRef.current;
      const tile = live.grid[y]?.[x];
      if (!tile) return;
      if (tile.building) {
        setSelectedTile({ x, y });
        sfx.play('click');
        return;
      }

      const res = placeBuilding(live, x, y, selectedTool);
      if (!res.ok) {
        sfx.play('warning');
        pushToast('warn', res.error ?? 'Cannot build here.');
        return;
      }
      setSelectedTile({ x, y });
      commitState(res.state);
      sfx.play('build');
    },
    [commitState, pushToast, selectedTool],
  );

  const handleUpgrade = useCallback(
    (x: number, y: number) => {
      const res = upgradeBuilding(stateRef.current, x, y);
      if (!res.ok) {
        sfx.play('warning');
        pushToast('warn', res.error ?? 'Cannot upgrade.');
        return;
      }
      commitState(res.state);
      sfx.play('upgrade');
    },
    [commitState, pushToast],
  );

  const handleDemolish = useCallback(
    (x: number, y: number) => {
      const res = demolishBuilding(stateRef.current, x, y);
      if (!res.ok) return;
      setSelectedTile(null);
      commitState(res.state);
      sfx.play('demolish');
    },
    [commitState],
  );

  const handleNextQuarter = useCallback(() => {
    withTurnLock(() => {
    const state = stateRef.current;
    if (state.status !== 'playing' || state.pendingEvent || state.pendingStoryBeatId) return;
    setTallyVisible(false);
    // Save compact WFS1 binary snapshot into rollback ring (last 6 quarters)
    const snap = encodeBinarySnapshot(state, profile);
    setRollbackRing((prev) => [...prev.slice(-5), snap]);
    const next = advanceQuarter(state);
    commitState(next);
    if (next.status === 'won' || next.status === 'won_space' || next.status === 'won_takeover') sfx.play('victory');
    else if (next.status !== 'playing') sfx.play('defeat');
    else if (next.pendingEvent) sfx.play('event');
    else if (next.yieldBreakdown.yieldPct >= 78) sfx.play('clean_batch');
    else if (next.resources.coolingCapacity < next.resources.thermalLoad) sfx.play('warning');
    else sfx.play('turn');
    });
  }, [commitState, profile, withTurnLock]);

  const handleAdvance4 = useCallback(() => {
    withTurnLock(() => {
    const state = stateRef.current;
    if (state.status !== 'playing' || state.pendingEvent || state.pendingStoryBeatId) return;
    const snap = encodeBinarySnapshot(state, profile);
    setRollbackRing((prev) => [...prev.slice(-5), snap]);
    const res = advanceMultipleQuarters(state, 4);
    commitState(res.state);
    if (res.state.status === 'won' || res.state.status === 'won_space' || res.state.status === 'won_takeover') sfx.play('victory');
    else if (res.state.status !== 'playing') sfx.play('defeat');
    else if (res.state.pendingEvent) sfx.play('event');
    else sfx.play('turn');
    pushToast(
      'info',
      `Simulated ${res.quartersAdvanced} quarter${res.quartersAdvanced === 1 ? '' : 's'} → Q${res.state.quarter}`,
    );
    });
  }, [commitState, profile, pushToast, withTurnLock]);

  const handleAutoStep = useCallback(() => {
    withTurnLock(() => {
    const state = stateRef.current;
    if (state.status !== 'playing' || state.pendingEvent || state.pendingStoryBeatId) return;
    const snap = encodeBinarySnapshot(state, profile);
    setRollbackRing((prev) => [...prev.slice(-5), snap]);
    const res = advanceUntilAlert(state, 8);
    commitState(res.state);
    sfx.play(res.state.pendingEvent ? 'event' : 'turn');
    pushToast('info', `Auto-Stepped ${res.quartersAdvanced}q — ${res.stopReason}`);
    });
  }, [commitState, profile, pushToast, withTurnLock]);

  const handleResearch = useCallback(
    (techId: string) => {
      const res = researchTech(stateRef.current, techId);
      if (!res.ok) {
        sfx.play('warning');
        pushToast('warn', res.error ?? 'Cannot research yet.');
        return;
      }
      commitState(res.state);
      sfx.play('tech');
    },
    [commitState, pushToast],
  );

  const handleResolveEvent = useCallback(
    (choiceIndex: 0 | 1 | 2) => {
      const res = resolveEvent(stateRef.current, choiceIndex);
      if (!res.ok) return;
      commitState(res.state);
      sfx.play('click');
    },
    [commitState],
  );

  const handleSelectNode = useCallback(
    (node: NodeTier) => {
      const res = selectActiveNode(state, node);
      if (!res.ok) return;
      commitState(res.state);
      sfx.play('click');
      pushToast('info', `Switched fab line to ${node} process node`);
    },
    [commitState, pushToast, state],
  );

  const toggleAudio = useCallback(() => {
    setAudioMuted((prev) => {
      const nextMuted = !prev;
      sfx.setMuted(nextMuted);
      if (!nextMuted) sfx.play('click');
      setProfile((p) => {
        const nextP = { ...p, audioMuted: nextMuted };
        saveToStorage(storage, state, nextP);
        return nextP;
      });
      return nextMuted;
    });
  }, [state, storage]);

  const handleSetViewMode = useCallback(
    (mode: '3d' | '2d') => {
      setViewMode(mode);
      setProfile((p) => {
        const nextP = { ...p, preferredViewMode: mode };
        saveToStorage(storage, state, nextP);
        return nextP;
      });
    },
    [state, storage],
  );

  const handleToggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      setProfile((p) => {
        const nextP = { ...p, reducedMotionOverride: next };
        saveToStorage(storage, state, nextP);
        return nextP;
      });
      return next;
    });
  }, [state, storage]);

  const commitReevaluated = useCallback(
    (rawNext: GameState) => {
      const ev = evaluateCampus(rawNext);
      commitState({
        ...rawNext,
        grid: ev.updatedGrid,
        resources: ev.resources,
        yieldBreakdown: ev.yieldBreakdown,
      });
    },
    [commitState],
  );

  // Global keyboard shortcuts (Space, 1-0, T, G, F, M, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        // Top-of-stack: Fabipedia drawer (z-60) closes before any underlying modal
        if (fabOpen) {
          setFabOpen(false);
          return;
        }
        setTechOpen(false);
        setWorldMapOpen(false);
        setStrategyOpen(false);
        setChronicleOpen(false);
        setFabOpen(false);
        setAwardsOpen(false);
        setSaveOpen(false);
        setTrophyOpen(false);
        setPhotoMode(false);
        setSelectedTile(null);
        return;
      }
      if (showSetup || state.pendingEvent || state.pendingStoryBeatId) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (!techOpen && !worldMapOpen && !strategyOpen && !chronicleOpen && !fabOpen && !awardsOpen && !saveOpen && !trophyOpen) {
          handleNextQuarter();
        }
        return;
      }
      const lower = e.key.toLowerCase();
      if (e.repeat) return;
      if (lower === 't') {
        setTechOpen((o) => !o);
      } else if (lower === 'w') {
        setWorldMapOpen((o) => !o);
      } else if (lower === 'g') {
        setStrategyOpen((o) => !o);
      } else if (lower === 'c') {
        setChronicleOpen((o) => !o);
      } else if (lower === 'p') {
        setPerfHudOpen((o) => !o);
      } else if (lower === 'f') {
        setFabOpen((o) => !o);
      } else if (lower === 'v') {
        setTrophyOpen((o) => !o);
      } else if (lower === 'm') {
        toggleAudio();
      } else if (/^[0-9]$/.test(e.key)) {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        const b = BUILDING_LIST[idx];
        if (b) {
          setSelectedTool(b.type);
          sfx.play('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    awardsOpen,
    fabOpen,
    handleNextQuarter,
    saveOpen,
    showSetup,
    state.pendingEvent,
    state.pendingStoryBeatId,
    strategyOpen,
    techOpen,
    toggleAudio,
    trophyOpen,
    worldMapOpen,
  ]);

  // Steam Deck / standard controller support (sticks/D-pad pan, A advance, B close, X/Y drawers, LB/RB tools)
  useGamepadControls({
    enabled: !showSetup,
    onAdvanceQuarter: () => {
      if (!state.pendingEvent && !state.pendingStoryBeatId && !techOpen && !worldMapOpen && !strategyOpen && !chronicleOpen && !fabOpen && !awardsOpen && !saveOpen) {
        handleNextQuarter();
      }
    },
    onCloseOverlay: () => {
      setTechOpen(false);
      setWorldMapOpen(false);
      setStrategyOpen(false);
      setChronicleOpen(false);
      setFabOpen(false);
      setAwardsOpen(false);
      setSaveOpen(false);
      setPhotoMode(false);
      setSelectedTile(null);
    },
    onToggleTech: () => setTechOpen((o) => !o),
    onToggleEmpire: () => setStrategyOpen((o) => !o),
    onToggleSettings: () => setSaveOpen((o) => !o),
    onCycleTool: (delta) => {
      const idx = BUILDING_LIST.findIndex((b) => b.type === selectedTool);
      const next = BUILDING_LIST[(idx + delta + BUILDING_LIST.length) % BUILDING_LIST.length];
      if (next) {
        setSelectedTool(next.type);
        sfx.play('click');
      }
    },
  });

  return (
    <div
      className={`safe-area-shell flex h-[100dvh] w-full flex-col overflow-hidden bg-[#060b14] text-slate-100 ${
        highContrast ? 'high-contrast' : ''
      }`}
      style={{ fontSize: `${textScalePct}%` }}
    >
      {/* Top HUD (hidden cleanly in Photo Mode) */}
      {!photoMode && (
        <TopHud
          state={state}
          locale={locale}
          colorblindMode={colorblindMode}
          audioMuted={audioMuted}
          sidebarOpen={sidebarOpen}
          onSelectNode={handleSelectNode}
          onOpenWorldMap={() => {
            sfx.play('click');
            setWorldMapOpen(true);
          }}
          onOpenTech={() => {
            sfx.play('click');
            setTechOpen(true);
          }}
          onOpenStrategy={() => {
            sfx.play('click');
            setStrategyTab(state.incomingTakeoverBid ? 'corps' : strategyTab);
            setStrategyOpen(true);
          }}
          onOpenChronicle={() => {
            sfx.play('click');
            setChronicleOpen(true);
          }}
          onOpenFabipedia={openFabipedia}
          onOpenAwards={() => {
            sfx.play('click');
            setAwardsOpen(true);
          }}
          onOpenTrophyVault={() => {
            sfx.play('click');
            setTrophyOpen(true);
          }}
          rankLabel={`R${rankInfo.tier} ${rankInfo.title}`}
          onOpenSaveMenu={() => {
            sfx.play('click');
            setSaveOpen(true);
          }}
          onTakeBridgeLoan={() => {
            const res = takeEmergencyBridgeLoan(state);
            if (!res.ok) {
              pushToast('warn', res.message);
              return;
            }
            commitState(res.state);
            sfx.play('event');
            pushToast('info', res.message);
          }}
          onToggleAudio={toggleAudio}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />
      )}

      {/* World Wire Rival Intel Ticker + Macro Economy Forecast (progressive disclosure after Q1 or Veteran mode) */}
      {!photoMode && (veteranShowAll || state.quarter >= 2 || state.upcomingCrisis) && (
        <WorldWireBar
          macro={state.macro}
          worldWire={state.worldWire}
          upcomingCrisis={state.upcomingCrisis}
          onOpenFabipedia={openFabipedia}
          onOpenEmpire={() => {
            setStrategyTab('corps');
            setStrategyOpen(true);
          }}
        />
      )}

      {/* Rivalry Nemesis Tracker (Q2+ for calm onboarding) */}
      {!photoMode && (veteranShowAll || state.quarter >= 2) && (
        <NemesisBanner
          nemesis={state.nemesis ?? null}
          colorblindMode={colorblindMode}
          onCounterAction={(target: NemesisCounterTarget) => {
            sfx.play('click');
            if (target === 'tech') setTechOpen(true);
            else if (target === 'sku') {
              setStrategyTab('silicon');
              setStrategyOpen(true);
            } else if (target === 'empire') {
              setStrategyTab('corps');
              setStrategyOpen(true);
            } else setSelectedTool('litho_bay');
          }}
        />
      )}

      {/* Dynamic optional Side Contract pills */}
      {!photoMode && (
        <ContractPills
          contracts={state.sideContracts ?? []}
          colorblindMode={colorblindMode}
          onAccept={(id) => {
            const res = acceptContractAction(state, id);
            if (!res.ok) return;
            commitState(res.state);
            sfx.play('click');
            pushToast('info', 'Side contract accepted — optional, zero penalty to decline.');
          }}
          onDecline={(id) => {
            const res = declineContractAction(state, id);
            if (!res.ok) return;
            commitState(res.state);
            sfx.play('click');
          }}
        />
      )}

      {/* Ambient Flow-State Coach (one high-signal card at a time) */}
      {!photoMode && (
        <FlowCoach
          tip={advisorTip}
          colorblindMode={colorblindMode}
          onFocusCamera={(tile) => {
            sfx.play('click');
            setFocusTile({ x: tile.x, y: tile.y, seq: Date.now() });
            setSelectedTile(tile);
          }}
          onDirectAction={(tip) => {
            sfx.play('click');
            if (tip.recommendedBuild) setSelectedTool(tip.recommendedBuild.type);
            else if (tip.directAction === 'open_tech') setTechOpen(true);
            else if (tip.directAction === 'open_sku') {
              setStrategyTab('silicon');
              setStrategyOpen(true);
            } else if (tip.directAction === 'open_empire') {
              setStrategyTab('corps');
              setStrategyOpen(true);
            }
          }}
          onOpenFabipedia={openFabipedia}
        />
      )}

      {/* Main 3D / 2D Stage + Collapsible Telemetry Sidebar */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative flex-1 min-w-0 h-full overflow-hidden">
          {viewMode === '3d' ? (
            <ErrorBoundary scope="campus3d" onFallbackTo2D={() => handleSetViewMode('2d')}>
              <Campus3D
                state={state}
                selectedTool={selectedTool}
                selectedTile={selectedTile}
                recommendedBuild={advisorTip.recommendedBuild}
                focusTile={focusTile}
                accentColorHex={accentColorHex}
                reducedMotion={reducedMotion}
                cameraPreset={cameraPreset}
                qualityPreset={qualityPreset}
                thermalOverlay={thermalOverlay}
                photoMode={photoMode}
                captureTrigger={captureTrigger}
                onTileClick={handleTileClick}
                onEquipFix={(fixType) => {
                  setSelectedTool(fixType);
                  sfx.play('click');
                  pushToast('info', `Equipped ${fixType.replace('_', ' ')} — click an open pad to place!`);
                }}
                onFrameMetrics={setFrameMs}
                onFallbackTo2D={() => handleSetViewMode('2d')}
              />
            </ErrorBoundary>
          ) : (
            <Campus2D
              state={state}
              selectedTool={selectedTool}
              selectedTile={selectedTile}
              recommendedBuild={advisorTip.recommendedBuild}
              reducedMotion={reducedMotion}
              accentColorHex={accentColorHex}
              onTileClick={handleTileClick}
            />
          )}

          {/* Quarter-End Score Tally Ribbon (auto-dismiss, click/Skip to instant-skip) */}
          {!photoMode && (
            <QuarterTallyBanner
              tally={state.lastQuarterTally ?? null}
              visible={tallyVisible && state.status === 'playing'}
              reducedMotion={reducedMotion}
              colorblindMode={colorblindMode}
              onDismiss={() => setTallyVisible(false)}
            />
          )}

          {/* Camera & 3D/2D Viewport Controls (top-right inside canvas) */}
          <div className="glass-panel absolute right-3 top-3 z-20 flex items-center gap-1 rounded-xl p-1 shadow-lg">
            {viewMode === '3d' && (
              <>
                <button
                  type="button"
                  onClick={() => setCameraPreset('iso')}
                  title="Isometric Tactical View"
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    cameraPreset === 'iso'
                      ? 'bg-cyan-500/25 text-cyan-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Iso
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset('cinematic')}
                  title="Low Cinematic Unreal Angle"
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    cameraPreset === 'cinematic'
                      ? 'bg-cyan-500/25 text-cyan-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Camera className="h-3 w-3" /> Cine
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset('top')}
                  title="Top-Down Overhead Angle"
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    cameraPreset === 'top'
                      ? 'bg-cyan-500/25 text-cyan-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Top
                </button>
                <button
                  type="button"
                  onClick={() => setThermalOverlay((v) => !v)}
                  title="Toggle 3D Thermal Heatmap Shader Overlay"
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    thermalOverlay
                      ? 'bg-amber-500/35 text-amber-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Flame className="h-3 w-3" /> Heat
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoMode((p) => !p)}
                  title="Toggle Clean Photo / Screenshot Mode"
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    photoMode
                      ? 'bg-emerald-500/35 text-emerald-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Eye className="h-3 w-3" /> {photoMode ? 'Exit Photo' : 'Photo'}
                </button>
                {photoMode && (
                  <button
                    type="button"
                    onClick={() => setCaptureTrigger((n) => n + 1)}
                    title="Download PNG Snapshot"
                    className="flex items-center gap-1 rounded-lg bg-cyan-600 px-2 py-1 text-[10px] font-bold text-white"
                  >
                    <Download className="h-3 w-3" /> PNG
                  </button>
                )}
                <div className="mx-0.5 h-4 w-px bg-slate-700" />
              </>
            )}
            <button
              type="button"
              onClick={() => handleSetViewMode(viewMode === '3d' ? '2d' : '3d')}
              title="Switch between 3D PBR WebGL and 2D Tactical Blueprint"
              className="flex items-center gap-1 rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-bold text-cyan-300 hover:bg-slate-800"
            >
              {viewMode === '3d' ? (
                <>
                  <Grid2x2 className="h-3 w-3" /> 2D
                </>
              ) : (
                <>
                  <Box className="h-3 w-3" /> 3D
                </>
              )}
            </button>
          </div>

          {/* shapez-inspired Top-Left Guided Objective Pill (Q1-Q3 progressive disclosure, zero collision with viewport controls) */}
          {!photoMode && !veteranShowAll && !guidedStep.done && !selectedTile && (
            <div className="glass-panel absolute left-3 top-14 z-20 flex max-w-[min(560px,calc(100%-24px))] items-center gap-2 rounded-full border border-emerald-400/50 px-3 py-1.5 text-[11px] shadow-xl md:top-3 md:max-w-[calc(100%-340px)]">
              <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-slate-950">
                STEP {guidedStep.stepNumber}/3
              </span>
              <span className="truncate font-semibold text-white">{guidedStep.label}</span>
              <span className="hidden font-mono text-[10px] text-emerald-300 sm:inline">
                ({guidedStep.progressText})
              </span>
              {guidedStep.ctaTarget === 'tech' && (
                <button
                  type="button"
                  onClick={() => setTechOpen(true)}
                  className="rounded-md bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white"
                >
                  Open Tech
                </button>
              )}
              {guidedStep.ctaTarget === 'sku' && (
                <button
                  type="button"
                  onClick={() => {
                    setStrategyTab('silicon');
                    setStrategyOpen(true);
                  }}
                  className="rounded-md bg-cyan-600 px-2 py-0.5 text-[10px] font-bold text-white"
                >
                  Open SKUs
                </button>
              )}
              <button
                type="button"
                onClick={() => setVeteranShowAll(true)}
                className="text-[10px] text-slate-400 hover:text-white whitespace-nowrap"
              >
                Show All
              </button>
            </div>
          )}

          {/* Internal Dev Perf / Checksum HUD (Toggle via Settings or Shortcut 'P') */}
          {perfHudOpen && !photoMode && (
            <div className="glass-panel absolute left-3 bottom-12 z-20 rounded-xl border border-emerald-400/40 px-3 py-2 font-mono text-[10px] text-emerald-200 shadow-lg">
              <div className="flex items-center justify-between gap-3 font-bold text-white">
                <span>KERNEL PERF &amp; CHECKSUM</span>
                <button
                  type="button"
                  onClick={() => openFabipedia('m7_deterministic_kernel')}
                  className="text-cyan-300 hover:underline"
                >
                  ?
                </button>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5">
                <span>Tick: {state.lastTickMs.toFixed(2)} ms</span>
                <span>Frame: {frameMs.toFixed(1)} ms ({Math.round(1000 / Math.max(1, frameMs))} FPS)</span>
                <span>Kernel Buf: {SHARED_KERNEL_BUFFER.byteLength} B</span>
                <span>Hash: 0x{stateHash}</span>
              </div>
            </div>
          )}

          {/* Floating Tile Inspector */}
          <TileInspector
            state={state}
            tilePos={selectedTile}
            onUpgrade={handleUpgrade}
            onDemolish={handleDemolish}
            onClose={() => setSelectedTile(null)}
            onOpenFabipedia={openFabipedia}
          />

          {/* Non-intrusive Achievement / Fabipedia Toast Stack */}
          <div className="pointer-events-none absolute bottom-3 right-3 z-30 flex flex-col items-end gap-1.5">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold shadow-xl backdrop-blur-md ${
                  t.kind === 'achievement'
                    ? 'border-amber-400/60 bg-amber-950/90 text-amber-200'
                    : t.kind === 'fabipedia'
                      ? 'border-cyan-400/60 bg-cyan-950/90 text-cyan-200'
                      : t.kind === 'warn'
                        ? 'border-rose-400/60 bg-rose-950/90 text-rose-200'
                        : 'border-slate-600 bg-slate-950/90 text-slate-100'
                }`}
              >
                {t.kind === 'achievement' && <Award className="h-3.5 w-3.5 text-amber-300" />}
                {t.kind === 'fabipedia' && <BookOpen className="h-3.5 w-3.5 text-cyan-300" />}
                <span>{t.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Telemetry Sidebar */}
        {!photoMode && (
          <TelemetrySidebar
            state={state}
            open={sidebarOpen}
            onOpenFabipedia={openFabipedia}
            onNewGame={() => setShowSetup(true)}
          />
        )}
      </main>

      {/* Bottom Build Dock & Turn Controls */}
      {!photoMode && (
        <BuildDock
          state={state}
          selectedTool={selectedTool}
          recommendedType={advisorTip.recommendedBuild?.type}
          onSelectTool={(type) => {
            setSelectedTool(type);
            sfx.play('click');
          }}
          onOpenFabipedia={openFabipedia}
          onNextQuarter={handleNextQuarter}
          onAdvance4={handleAdvance4}
          onAutoStep={handleAutoStep}
        />
      )}

      {/* Modals & Drawers */}
      {showSetup && (
        <SetupModal
          hasSavedGame={Boolean(loadSaveFromStorage(storage))}
          profile={profile}
          metaProfile={metaProfile}
          onResumeSaved={() => setShowSetup(false)}
          onStartNew={handleStartNew}
          onOpenFabipedia={openFabipedia}
        />
      )}

      <TechTreeModal
        state={state}
        open={techOpen}
        onClose={() => setTechOpen(false)}
        onResearch={handleResearch}
        onOpenFabipedia={openFabipedia}
      />

      <WorldMapModal
        open={worldMapOpen}
        state={state}
        onClose={() => setWorldMapOpen(false)}
        onOpenFabipedia={openFabipedia}
        onOpenEmpireTab={(tab) => {
          setStrategyTab(tab);
          setStrategyOpen(true);
        }}
        onSelectTransitLane={(lane) => {
          commitReevaluated(setTransitLane(state, lane));
          sfx.play('click');
          pushToast('info', `Switched global freight corridor to ${lane.replace('_', ' ')}`);
        }}
      />

      <GrandStrategyDrawer
        open={strategyOpen}
        initialTab={strategyTab}
        state={state}
        onClose={() => setStrategyOpen(false)}
        onOpenFabipedia={openFabipedia}
        onAcceptDeal={(dealId) => {
          const res = acceptCorpDeal(state, dealId);
          if (!res.ok) {
            pushToast('warn', res.error ?? 'Deal failed');
            return;
          }
          commitReevaluated(res.state);
          sfx.play('build');
          pushToast('info', 'Corporate pact signed!');
        }}
        onBuyStake={(corpId) => {
          const res = buyCorpStake(state, corpId);
          if (!res.ok) {
            pushToast('warn', res.error ?? 'Cannot buy stake');
            return;
          }
          commitReevaluated(res.state);
          sfx.play('build');
          if (res.message) pushToast('info', res.message);
        }}
        onSellStake={(corpId) => {
          const res = sellCorpStake(state, corpId);
          if (!res.ok) return;
          commitReevaluated(res.state);
          sfx.play('click');
        }}
        onTakeover={(corpId) => {
          const res = launchHostileTakeover(state, corpId);
          if (!res.ok) {
            pushToast('warn', res.error ?? 'Takeover failed');
            return;
          }
          commitReevaluated(res.state);
          sfx.play('tech');
          if (res.message) pushToast('achievement', res.message);
        }}
        onDefendBid={(defense) => {
          const res = defendHostileBid(state, defense);
          if (!res.ok) return;
          commitReevaluated(res.state);
          sfx.play('event');
          if (res.message) pushToast('info', res.message);
        }}
        onCovertOp={(opId, targetId) => {
          const res = executeCovertOp(state, opId, targetId);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play(res.caught ? 'warning' : 'tech');
          pushToast(res.caught ? 'warn' : 'info', res.message);
        }}
        onBackroomDeal={(dealId) => {
          const res = executeBackroomDeal(state, dealId);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play(res.exposed ? 'warning' : 'event');
          pushToast(res.exposed ? 'warn' : 'info', res.message);
        }}
        onUpgradeDefense={() => {
          const res = upgradeDefenseTier(state);
          if (!res.ok) {
            pushToast('warn', res.error ?? 'Cannot upgrade defense clearance');
            return;
          }
          commitReevaluated(res.state);
          sfx.play('upgrade');
          pushToast('info', 'Trusted Foundry defense clearance upgraded!');
        }}
        onLaunchOrbital={() => {
          const res = launchOrbitalPayload(state);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play(res.launched ? 'victory' : 'warning');
          pushToast(res.launched ? 'achievement' : 'warn', res.message);
        }}
        onInteractChar={(charId, action) => {
          const res = interactWithCharacter(state, charId, action);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play('click');
          pushToast('info', res.message);
        }}
        onRecruitScientist={(sciId) => {
          const res = recruitScientist(state, sciId);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play('build');
          pushToast('info', res.message);
        }}
        onAssignScientist={(sciId, assignment) => {
          const res = assignScientist(state, sciId, assignment);
          if (!res.ok) return;
          commitReevaluated(res.state);
          sfx.play('click');
        }}
        onScientistPolicy={(sciId, policy) => {
          const res = scientistPaperPolicy(state, sciId, policy);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play('tech');
          pushToast('info', res.message);
        }}
        onLaunchSku={(opts) => {
          const res = launchNewSku(state, opts);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play('tech');
          pushToast('achievement', res.message);
        }}
        onToggleSkuActive={(skuId, active) => {
          commitReevaluated(updateSkuSettings(state, skuId, { active }));
          sfx.play('click');
        }}
        onManageMaterial={(matId, action) => {
          const res = manageSupplyMaterial(state, matId, action);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play('build');
          pushToast('info', res.message);
        }}
        onSetTransitLane={(lane) => {
          commitReevaluated(setTransitLane(state, lane));
          sfx.play('click');
        }}
        onUpgradeEsd={() => {
          const res = upgradeEsdPackaging(state);
          if (!res.ok) {
            pushToast('warn', res.message);
            return;
          }
          commitReevaluated(res.state);
          sfx.play('upgrade');
          pushToast('info', res.message);
        }}
      />

      <EventModal
        state={state}
        onResolve={handleResolveEvent}
        onOpenFabipedia={openFabipedia}
      />

      <StoryBeatModal
        state={state}
        onResolve={(idx) => {
          const res = resolveStoryBeat(state, idx);
          if (!res.ok) return;
          commitState(res.state);
          sfx.play('tech');
          pushToast('info', res.message);
        }}
        onOpenFabipedia={openFabipedia}
      />

      <Suspense fallback={null}>
        {fabOpen && (
          <FabipediaDrawer
            open={fabOpen}
            focusEntryId={fabFocusId}
            unlockedIds={state.unlockedFabipedia}
            masteredQuizIds={metaProfile.masteredQuizIds}
            colorblindMode={colorblindMode}
            onMasterQuiz={(entryId) => {
              const res = recordQuizMastery(metaRef.current, entryId);
              if (res.alreadyMastered) return;
              metaRef.current = res.profile;
              setMetaProfile(res.profile);
              saveMetaProfileToStorage(storage, res.profile);
              sfx.play('quiz_correct');
              pushToast('achievement', `Scholar ★ Quiz mastered · +${res.xpGained} Director XP`);
            }}
            onClose={() => setFabOpen(false)}
          />
        )}
        {trophyOpen && (
          <TrophyVaultModal
            open={trophyOpen}
            metaProfile={metaProfile}
            colorblindMode={colorblindMode}
            onSelectCosmetics={(patch: { theme?: CleanroomThemeId; emblem?: BannerEmblemId }) => {
              const next = selectProfileCosmetics(metaRef.current, patch);
              metaRef.current = next;
              setMetaProfile(next);
              saveMetaProfileToStorage(storage, next);
              sfx.play('click');
            }}
            onClose={() => setTrophyOpen(false)}
          />
        )}
      </Suspense>

      <AwardsModal
        open={awardsOpen}
        profile={profile}
        onClose={() => setAwardsOpen(false)}
      />

      <SaveSettingsModal
        open={saveOpen}
        state={state}
        viewMode={viewMode}
        qualityPreset={qualityPreset}
        reducedMotion={reducedMotion}
        colorblindMode={colorblindMode}
        highContrast={highContrast}
        textScalePct={textScalePct}
        locale={locale}
        audioVolumes={audioVolumes}
        perfHudOpen={perfHudOpen}
        canRollback={rollbackRing.length > 0}
        hasAutoBackup={Boolean(loadBackupFromStorage(storage))}
        onClose={() => setSaveOpen(false)}
        onExportJson={() => serializeSave(state, profile)}
        onExportBinaryBase64={() => encodeBinaryBase64(state, profile)}
        onImportJson={(raw) => {
          const trimmed = raw.trim();
          if (trimmed.startsWith('WFS1:')) {
            const bin = decodeBinaryBase64(trimmed);
            if (!bin.ok) return { ok: false, message: bin.error };
            setState(bin.state);
            setProfile(bin.profile);
            saveToStorage(storage, bin.state, bin.profile);
            setShowSetup(false);
            return {
              ok: true,
              message: `Verified WFS1 Binary Replay (CRC32 0x${bin.checksumHex}, Q${bin.headerQuarter})!`,
            };
          }
          const res = deserializeSave(trimmed);
          if (!res.ok) return { ok: false, message: res.error };
          setState(res.envelope.state);
          setProfile(res.envelope.profile);
          saveToStorage(storage, res.envelope.state, res.envelope.profile);
          setShowSetup(false);
          return {
            ok: true,
            message: res.migrated
              ? 'Imported & migrated legacy save cleanly!'
              : 'Save imported cleanly!',
          };
        }}
        onRollbackQuarter={() => {
          const prevSnap = rollbackRing[rollbackRing.length - 1];
          if (!prevSnap) return;
          const decoded = decodeBinarySnapshot(prevSnap);
          if (!decoded.ok) return;
          setRollbackRing((prev) => prev.slice(0, -1));
          setState(decoded.state);
          saveToStorage(storage, decoded.state, decoded.profile);
          sfx.play('click');
        }}
        onRestoreAutoBackup={() => {
          const backup = loadBackupFromStorage(storage);
          if (!backup) {
            return { ok: false, message: 'No rolling auto-backup snapshot found yet.' };
          }
          setState(backup.state);
          setProfile(backup.profile);
          saveToStorage(storage, backup.state, backup.profile);
          setShowSetup(false);
          sfx.play('click');
          return {
            ok: true,
            message: `Restored rolling backup cleanly to Q${backup.state.quarter} (${backup.state.seedCode})!`,
          };
        }}
        onTogglePerfHud={() => setPerfHudOpen((o) => !o)}
        onSetViewMode={handleSetViewMode}
        onSetQualityPreset={setQualityPreset}
        onToggleReducedMotion={handleToggleReducedMotion}
        onToggleColorblind={() => setColorblindMode((v) => !v)}
        onToggleHighContrast={() => setHighContrast((v) => !v)}
        onSetTextScalePct={setTextScalePct}
        onSetLocale={setLocale}
        onSetAudioVolumes={(patch) => {
          soundEngine.setVolumes(patch);
          setAudioVolumes(soundEngine.getVolumes());
        }}
        onConfirmReset={() => {
          setSaveOpen(false);
          setShowSetup(true);
        }}
      />

      <ChronicleModal
        open={chronicleOpen}
        state={state}
        onClose={() => setChronicleOpen(false)}
      />

      <EndgameModal
        state={state}
        onContinueEndless={() => {
          const endless = enableEndlessMode(state);
          commitState(endless);
          pushToast('info', 'Endless Sandbox unlocked! Keep pushing to 1.4nm High-NA.');
        }}
        onOpenChronicle={() => setChronicleOpen(true)}
        onPlayAgain={() => setShowSetup(true)}
      />
    </div>
  );
};
export default App;
