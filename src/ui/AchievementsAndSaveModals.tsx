import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  Infinity as InfinityIcon,
  Monitor,
  Play,
  RotateCcw,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, computeCampaignScore } from '../sim/achievements';
import type { PersistentProfile } from '../sim/save';
import type { GameState } from '../sim/types';

/* ==================== ACHIEVEMENTS & DAILY LEADERBOARD MODAL ==================== */
interface AwardsModalProps {
  open: boolean;
  profile: PersistentProfile;
  onClose: () => void;
}

export const AwardsModal: React.FC<AwardsModalProps> = ({ open, profile, onClose }) => {
  if (!open) return null;
  const unlocked = new Set(profile.unlockedAchievements);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md">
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
  reducedMotion: boolean;
  onClose: () => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; message: string };
  onSetViewMode: (mode: '3d' | '2d') => void;
  onToggleReducedMotion: () => void;
  onConfirmReset: () => void;
}

export const SaveSettingsModal: React.FC<SaveSettingsModalProps> = ({
  open,
  state,
  viewMode,
  reducedMotion,
  onClose,
  onExportJson,
  onImportJson,
  onSetViewMode,
  onToggleReducedMotion,
  onConfirmReset,
}) => {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(onExportJson());
      setFeedback('Copied save JSON to clipboard!');
    } catch {
      setFeedback('Clipboard unavailable — use Download JSON instead.');
    }
  };

  const handleImport = () => {
    const res = onImportJson(importText);
    setFeedback(res.message);
    if (res.ok) setImportText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-2xl border border-cyan-400/35 bg-[#0b1322] p-5 shadow-2xl space-y-4">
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

        {/* Display & Accessibility */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSetViewMode(viewMode === '3d' ? '2d' : '3d')}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-slate-900 px-3 text-xs font-bold text-cyan-200 hover:bg-slate-800"
          >
            <Monitor className="h-4 w-4" />
            Renderer: {viewMode === '3d' ? '3D PBR WebGL' : '2D Tactical'}
          </button>
          <button
            type="button"
            onClick={onToggleReducedMotion}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-200 hover:border-cyan-400"
          >
            Motion: {reducedMotion ? 'Reduced' : 'Full'}
          </button>
        </div>

        {/* Export Save */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
          <div className="text-xs font-bold text-white">
            Transfer Save Between Desktop &amp; Android
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-600/80 text-xs font-bold text-white hover:bg-cyan-500"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-bold text-slate-200 hover:border-cyan-400"
            >
              <Copy className="h-3.5 w-3.5" /> Copy JSON
            </button>
          </div>
          <textarea
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste exported JSON save here to import..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] text-slate-200 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={!importText.trim()}
            onClick={handleImport}
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-600/25 text-xs font-bold text-emerald-200 hover:bg-emerald-600/40 disabled:opacity-40"
          >
            <Upload className="h-3.5 w-3.5" /> Import Save JSON
          </button>
          {feedback && <div className="text-xs font-semibold text-cyan-300">{feedback}</div>}
        </div>

        {/* Keyboard Shortcuts reference */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 font-mono text-[10.5px] text-slate-400">
          Shortcuts: <span className="text-slate-200">Space</span> Next Qtr ·{' '}
          <span className="text-slate-200">1–0</span> Buildings ·{' '}
          <span className="text-slate-200">T</span> Tech ·{' '}
          <span className="text-slate-200">F</span> Fabipedia ·{' '}
          <span className="text-slate-200">M</span> Mute ·{' '}
          <span className="text-slate-200">Esc</span> Close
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
  onPlayAgain: () => void;
}

export const EndgameModal: React.FC<EndgameModalProps> = ({
  state,
  onContinueEndless,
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
