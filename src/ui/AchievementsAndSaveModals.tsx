import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  FileBarChart2,
  Infinity as InfinityIcon,
  Monitor,
  Play,
  RotateCcw,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import type { AudioVolumes } from '../audio/soundEngine';
import { LOCALE_LIST, type LocaleId } from '../i18n';
import type { QualityPreset } from '../render3d/Campus3D';
import { ACHIEVEMENTS, computeCampaignScore } from '../sim/achievements';
import type { PersistentProfile } from '../sim/save';
import type { GameState } from '../sim/types';
import { useModalAccessibility } from './useModalAccessibility';

/* ==================== ACHIEVEMENTS & DAILY LEADERBOARD MODAL ==================== */
interface AwardsModalProps {
  open: boolean;
  profile: PersistentProfile;
  onClose: () => void;
}

export const AwardsModal: React.FC<AwardsModalProps> = ({ open, profile, onClose }) => {
  useModalAccessibility(open, onClose);
  if (!open) return null;
  const unlocked = new Set(profile.unlockedAchievements);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Milestones and Daily Leaderboard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-2xl border border-amber-400/35 bg-[#0b1322] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                Milestones &amp; Daily Leaderboard
              </h2>
              <p className="text-xs text-slate-400">
                Unlocked {unlocked.size} / {ACHIEVEMENTS.length} persistent milestones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Awards"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const earned = unlocked.has(a.id);
              return (
                <div
                  key={a.id}
                  className={`rounded-xl border p-3 ${
                    earned
                      ? 'border-amber-400/50 bg-amber-500/12'
                      : 'border-slate-800 bg-slate-900/60 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-white">{a.title}</span>
                    {earned && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{a.description}</p>
                </div>
              );
            })}
          </div>

          {profile.dailyScores.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Trophy className="h-4 w-4" /> Local Daily Challenge History
              </div>
              <div className="space-y-1.5">
                {profile.dailyScores.map((d) => (
                  <div
                    key={d.dateKey}
                    className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-1.5 font-mono text-xs"
                  >
                    <span className="text-cyan-300">{d.dateKey}</span>
                    <span className="text-slate-300">
                      {d.activeNode} · {d.yieldPct.toFixed(0)}% · {d.marketShare.toFixed(0)}%
                    </span>
                    <span className="font-extrabold text-amber-300">{d.score} pts</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== SAVE / IMPORT / SETTINGS MODAL ==================== */
interface SaveSettingsModalProps {
  open: boolean;
  state: GameState;
  viewMode: '3d' | '2d';
  qualityPreset: QualityPreset;
  reducedMotion: boolean;
  colorblindMode: boolean;
  highContrast: boolean;
  textScalePct: number;
  locale: LocaleId;
  audioVolumes: AudioVolumes;
  perfHudOpen: boolean;
  canRollback: boolean;
  hasAutoBackup: boolean;
  onClose: () => void;
  onExportJson: () => string;
  onExportBinaryBase64: () => string;
  onImportJson: (raw: string) => { ok: boolean; message: string };
  onRollbackQuarter: () => void;
  onRestoreAutoBackup: () => { ok: boolean; message: string };
  onTogglePerfHud: () => void;
  onSetViewMode: (mode: '3d' | '2d') => void;
  onSetQualityPreset: (q: QualityPreset) => void;
  onToggleReducedMotion: () => void;
  onToggleColorblind: () => void;
  onToggleHighContrast: () => void;
  onSetTextScalePct: (pct: number) => void;
  onSetLocale: (loc: LocaleId) => void;
  onSetAudioVolumes: (patch: Partial<AudioVolumes>) => void;
  onConfirmReset: () => void;
}

export const SaveSettingsModal: React.FC<SaveSettingsModalProps> = ({
  open,
  state,
  viewMode,
  qualityPreset,
  reducedMotion,
  colorblindMode,
  highContrast,
  textScalePct,
  locale,
  audioVolumes,
  perfHudOpen,
  canRollback,
  hasAutoBackup,
  onClose,
  onExportJson,
  onExportBinaryBase64,
  onImportJson,
  onRollbackQuarter,
  onRestoreAutoBackup,
  onTogglePerfHud,
  onSetViewMode,
  onSetQualityPreset,
  onToggleReducedMotion,
  onToggleColorblind,
  onToggleHighContrast,
  onSetTextScalePct,
  onSetLocale,
  onSetAudioVolumes,
  onConfirmReset,
}) => {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  useModalAccessibility(open, onClose);

  if (!open) return null;

  const handleDownload = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wafer-state-${state.seedCode}-Q${state.quarter}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported save JSON file!');
  };

  const handleImport = () => {
    const res = onImportJson(importText);
    setFeedback(res.message);
    if (res.ok) setImportText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Save Data and Display Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-cyan-400/35 bg-[#0b1322] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-white">Save Data &amp; Display Settings</h2>
            <p className="text-xs text-slate-400">
              Auto-saved every quarter · Fabipedia progress persists across runs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Display, Quality, Language & WCAG 2.2 AA Accessibility */}
        <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-cyan-300">
            Graphics, Accessibility (WCAG AA) &amp; Language
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSetViewMode(viewMode === '3d' ? '2d' : '3d')}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-cyan-400/40 bg-slate-950 px-2.5 text-xs font-bold text-cyan-200"
            >
              <Monitor className="h-3.5 w-3.5" />
              {viewMode === '3d' ? '3D PBR WebGL2' : '2D Tactical'}
            </button>
            <button
              type="button"
              onClick={() =>
                onSetQualityPreset(
                  qualityPreset === 'high'
                    ? 'balanced'
                    : qualityPreset === 'balanced'
                      ? 'low'
                      : 'high',
                )
              }
              className="flex min-h-[40px] items-center justify-center rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs font-bold text-slate-200"
            >
              Quality: {qualityPreset.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={onToggleColorblind}
              className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-bold ${
                colorblindMode
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              Colorblind Icons: {colorblindMode ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onToggleHighContrast}
              className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-bold ${
                highContrast
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              High Contrast: {highContrast ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-bold ${
                reducedMotion
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              Motion: {reducedMotion ? 'Reduced' : 'Full'}
            </button>
            <div className="flex items-center justify-between gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2">
              <span className="text-[10.5px] font-bold text-slate-400">Lang</span>
              <div className="flex gap-1">
                {LOCALE_LIST.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => onSetLocale(loc.id)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      locale === loc.id ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* UI Text Scale Slider (90%-125%) */}
          <div className="flex items-center gap-3 text-xs">
            <label htmlFor="text-scale-slider" className="w-28 text-[11px] text-slate-300">
              Text Scale: <strong className="font-mono text-cyan-300">{textScalePct}%</strong>
            </label>
            <input
              id="text-scale-slider"
              type="range"
              min={90}
              max={125}
              step={5}
              value={textScalePct}
              onChange={(e) => onSetTextScalePct(Number(e.target.value))}
              className="flex-1 accent-cyan-400"
            />
          </div>

          {/* Procedural Audio Volume Sliders (Master / SFX / Cleanroom HVAC Ambience) */}
          <div className="grid grid-cols-3 gap-2 border-t border-slate-800 pt-2 text-[10.5px]">
            <label className="flex flex-col gap-1 text-slate-300">
              Master {Math.round(audioVolumes.master * 100)}%
              <input
                type="range"
                aria-label="Master Volume"
                min={0}
                max={1}
                step={0.05}
                value={audioVolumes.master}
                onChange={(e) => onSetAudioVolumes({ master: Number(e.target.value) })}
                className="accent-cyan-400"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-300">
              SFX {Math.round(audioVolumes.sfx * 100)}%
              <input
                type="range"
                aria-label="SFX Volume"
                min={0}
                max={1}
                step={0.05}
                value={audioVolumes.sfx}
                onChange={(e) => onSetAudioVolumes({ sfx: Number(e.target.value) })}
                className="accent-emerald-400"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-300">
              HVAC {Math.round(audioVolumes.ambience * 100)}%
              <input
                type="range"
                aria-label="Cleanroom Ambience Volume"
                min={0}
                max={1}
                step={0.05}
                value={audioVolumes.ambience}
                onChange={(e) => onSetAudioVolumes({ ambience: Number(e.target.value) })}
                className="accent-violet-400"
              />
            </label>
          </div>
        </div>

        {/* Export Save (JSON + WFS1 Binary CRC32 Replay + Rollback + Perf HUD) */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Saves, WFS1 Binary CRC32 Replay &amp; Dev Diagnostics
            </span>
            <button
              type="button"
              onClick={onTogglePerfHud}
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                perfHudOpen
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              Perf HUD: {perfHudOpen ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={handleDownload}
              className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-600/80 text-[11px] font-bold text-white hover:bg-cyan-500"
            >
              <Download className="h-3.5 w-3.5" /> JSON File
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(onExportBinaryBase64());
                  setFeedback('Copied WFS1 Binary CRC32 Replay string!');
                } catch {
                  setFeedback('Clipboard unavailable — export JSON file instead.');
                }
              }}
              className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-violet-400/50 bg-violet-600/60 text-[11px] font-bold text-white hover:bg-violet-500"
            >
              <Copy className="h-3.5 w-3.5" /> WFS1 Binary
            </button>
            <button
              type="button"
              disabled={!canRollback}
              onClick={() => {
                onRollbackQuarter();
                setFeedback('Rolled back 1 quarter from deterministic WFS1 ring buffer!');
              }}
              className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-amber-400/50 bg-amber-600/30 text-[11px] font-bold text-amber-200 disabled:opacity-35"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Rollback 1Q
            </button>
            <button
              type="button"
              disabled={!hasAutoBackup}
              onClick={() => {
                const res = onRestoreAutoBackup();
                setFeedback(res.message);
              }}
              className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-600/20 text-[11px] font-bold text-emerald-200 disabled:opacity-35"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Auto-Backup
            </button>
          </div>
          <textarea
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste JSON save OR WFS1:... Binary CRC32 replay string to import..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] text-slate-200 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={!importText.trim()}
            onClick={handleImport}
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-600/25 text-xs font-bold text-emerald-200 hover:bg-emerald-600/40 disabled:opacity-40"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON or WFS1 Binary Replay
          </button>
          {feedback && <div className="text-xs font-semibold text-cyan-300">{feedback}</div>}
        </div>

        {/* Keyboard Shortcuts reference */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 font-mono text-[10.5px] text-slate-400">
          Shortcuts: <span className="text-slate-200">Space</span> Next Qtr ·{' '}
          <span className="text-slate-200">1–0</span> Buildings ·{' '}
          <span className="text-slate-200">T</span> Tech ·{' '}
          <span className="text-slate-200">G</span> Empire ·{' '}
          <span className="text-slate-200">F</span> Fabipedia ·{' '}
          <span className="text-slate-200">P</span> Perf HUD ·{' '}
          <span className="text-slate-200">M</span> Mute ·{' '}
          <span className="text-slate-200">Esc</span> Close ·{' '}
          <span className="text-cyan-300">Gamepad/Deck Supported</span>
        </div>

        {/* Reset Confirmation */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Start New Campaign
            </button>
          ) : (
            <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-rose-500/50 bg-rose-950/50 px-3 py-2">
              <span className="text-xs font-semibold text-rose-200">
                Start fresh? (Fabipedia stays unlocked!)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="rounded border border-slate-600 px-2.5 py-1 text-xs text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingReset(false);
                    onConfirmReset();
                  }}
                  className="rounded bg-rose-600 px-2.5 py-1 text-xs font-bold text-white"
                >
                  Confirm New
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== ENDGAME VICTORY / DEFEAT MODAL ==================== */
interface EndgameModalProps {
  state: GameState;
  onContinueEndless: () => void;
  onOpenChronicle: () => void;
  onPlayAgain: () => void;
}

export const EndgameModal: React.FC<EndgameModalProps> = ({
  state,
  onContinueEndless,
  onOpenChronicle,
  onPlayAgain,
}) => {
  if (state.status === 'playing') return null;
  const won =
    state.status === 'won' || state.status === 'won_space' || state.status === 'won_takeover';
  const score = computeCampaignScore(state);

  const title =
    state.status === 'won_space'
      ? 'SPACE HEGEMONY ACHIEVED'
      : state.status === 'won_takeover'
        ? 'CORPORATE MONOPOLY VICTORY'
        : state.status === 'won'
          ? 'SILICON HEGEMONY ACHIEVED'
          : state.status === 'lost_embargo'
            ? 'TOTAL GEOPOLITICAL EMBARGO'
            : state.status === 'lost_bankrupt'
              ? 'CAMPUS INSOLVENCY'
              : '40-QUARTER TERM COMPLETE';

  const subtitle =
    state.status === 'won_space'
      ? `Your Orbital AI Datacenter constellation is live in Low-Earth Orbit at ${state.yieldBreakdown.yieldPct.toFixed(1)}% wafer yield by Quarter ${state.quarter}!`
      : state.status === 'won_takeover'
        ? `Through strategic M&A and vertical integration, you unified the global semiconductor supply chain at ${state.marketShare.toFixed(1)}% market share!`
        : state.status === 'won'
          ? `Your megafab reached ${state.activeNode} at ${state.yieldBreakdown.yieldPct.toFixed(1)}% yield and ${state.marketShare.toFixed(1)}% global market share by Quarter ${state.quarter}!`
          : state.status === 'lost_embargo'
            ? 'Geopolitical tension reached 100. Export licenses were frozen and cleanroom supply lanes closed.'
            : state.status === 'lost_bankrupt'
              ? 'Cleanroom upkeep outpaced wafer shipments and creditors halted campus operations.'
              : `40 quarters elapsed on ${state.activeNode} (${state.yieldBreakdown.yieldPct.toFixed(1)}% yield, ${state.marketShare.toFixed(1)}% share).`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-2xl border border-cyan-400/45 bg-[#0c1526] p-6 text-center shadow-2xl">
        <span
          className={`inline-block rounded-full border px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-widest ${
            won
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
              : 'border-rose-400/50 bg-rose-500/20 text-rose-300'
          }`}
        >
          {won ? 'Campaign Victory' : 'Campaign Ended'}
        </span>
        <h2 className="mt-2 text-2xl font-extrabold text-white">{title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{subtitle}</p>

        <div className="mt-4 grid grid-cols-2 gap-2 text-left font-mono text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Foundry Score</div>
            <div className="text-lg font-extrabold text-amber-300">{score}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Process Node</div>
            <div className="text-lg font-extrabold text-violet-300">{state.activeNode}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Wafer Yield</div>
            <div className="text-base font-extrabold text-emerald-300">
              {state.yieldBreakdown.yieldPct.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
            <div className="text-[10px] text-slate-400">Market Share</div>
            <div className="text-base font-extrabold text-cyan-300">
              {state.marketShare.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenChronicle}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/15 text-xs font-extrabold text-cyan-200 hover:bg-cyan-500/25"
          >
            <FileBarChart2 className="h-4 w-4" /> View Executive Post-Mortem &amp; Replay
          </button>
          {won && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-600/25 text-xs font-extrabold text-emerald-200 hover:bg-emerald-600/35"
            >
              <InfinityIcon className="h-4 w-4" /> Continue in Endless Sandbox
            </button>
          )}
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-600 to-sky-600 text-sm font-extrabold text-white shadow-lg hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" /> Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
