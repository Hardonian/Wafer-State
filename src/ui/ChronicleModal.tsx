import React, { useState } from 'react';
import { Award, Copy, Download, FileBarChart2, X } from 'lucide-react';
import { TOTAL_FABIPEDIA_ENTRIES } from '../sim/achievements';
import { buildChronicleReport, exportChronicleReplayJson } from '../sim/chronicle';
import type { GameState } from '../sim/types';
import { Sparkline } from './Sparkline';

interface ChronicleModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export const ChronicleModal: React.FC<ChronicleModalProps> = ({ open, state, onClose }) => {
  const [notice, setNotice] = useState<string | null>(null);
  if (!open) return null;

  const report = buildChronicleReport(state);
  const maxVal = Math.max(100, ...report.rivalStandings.map((r) => r.valuationM));
  const valSeries = report.snapshots.map((s) => s.valuationM);
  const yieldSeries = report.snapshots.map((s) => s.yieldPct);

  const handleExportReplay = () => {
    const json = exportChronicleReplayJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wafer-state-chronicle-${state.seedCode}-Q${state.quarter}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Exported JSON Chronicle Replay!');
  };

  const handleCopySeed = async () => {
    try {
      await navigator.clipboard.writeText(report.seedCode);
      setNotice(`Copied seed code ${report.seedCode}!`);
    } catch {
      setNotice(`Shareable Seed: ${report.seedCode}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md">
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl border border-cyan-400/40 bg-[#0b1322] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileBarChart2 className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white sm:text-lg">
                  {report.outcomeTitle}
                </h2>
                {report.medal !== 'none' && (
                  <span className="flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-200">
                    <Award className="h-3 w-3" /> {report.medal} Medal
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">{report.causeSummary}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Chronicle"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-mono">
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[10px] text-slate-400">Foundry Score</div>
              <div className="text-lg font-extrabold text-amber-300">{report.foundryScore}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[10px] text-slate-400">Valuation</div>
              <div className="text-lg font-extrabold text-emerald-300">${report.playerValuationM}M</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[10px] text-slate-400">Fabipedia Found</div>
              <div className="text-lg font-extrabold text-cyan-300">
                {report.fabipediaCount}/{TOTAL_FABIPEDIA_ENTRIES}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[10px] text-slate-400">Seed Code</div>
              <div className="truncate text-sm font-extrabold text-violet-300">{report.seedCode}</div>
            </div>
          </div>

          {/* Valuation & Yield Telemetry Sparklines */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Foundry Valuation Curve ($M)
              </div>
              <Sparkline data={valSeries} color="#22d3ee" height={52} />
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Wafer Yield History (%)
              </div>
              <Sparkline data={yieldSeries} color="#34d399" min={15} max={100} height={52} />
            </div>
          </div>

          {/* Rival Valuation Standings */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Global Semiconductor Valuation Comparison
            </div>
            <div className="space-y-1.5">
              {report.rivalStandings.map((r) => (
                <div key={r.name} className="flex items-center gap-2 text-xs">
                  <span
                    className={`w-36 truncate font-bold ${
                      r.isPlayer ? 'text-cyan-300' : r.owned ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {r.name} {r.owned ? '(Owned)' : ''}
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        r.isPlayer ? 'bg-cyan-400' : r.owned ? 'bg-emerald-400' : 'bg-indigo-400/70'
                      }`}
                      style={{ width: `${Math.max(6, Math.round((r.valuationM / maxVal) * 100))}%` }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono text-[11px] font-bold text-slate-200">
                    ${r.valuationM}M
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Timeline Inflection Markers */}
          {report.inflections.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Key Inflection Milestones
              </div>
              <div className="space-y-1.5">
                {report.inflections.map((inf, idx) => (
                  <div
                    key={`${inf.quarter}_${idx}`}
                    className="flex items-center gap-2 rounded-lg bg-slate-950/65 px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-mono text-[10.5px] font-bold text-cyan-300">
                      Q{inf.quarter}
                    </span>
                    <span
                      className={
                        inf.tone === 'positive'
                          ? 'text-emerald-200'
                          : inf.tone === 'danger'
                            ? 'text-rose-200'
                            : 'text-amber-200'
                      }
                    >
                      {inf.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tension-vs-Mastery Pacing Readout */}
          <div
            aria-label="Tension versus Mastery Pacing"
            className="rounded-xl border border-violet-400/30 bg-slate-900/75 p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-violet-300">
              <span>Tension vs. Mastery Pacing</span>
              <span className="font-mono text-[10px] normal-case text-slate-400">
                Peak Flow {report.pacing.peakStreakMultiplier.toFixed(2)}x · {report.pacing.contractsCompleted} contracts
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 text-[10px] text-emerald-300">● Mastery Index (0–100)</div>
                <Sparkline data={report.pacing.masterySeries} color="#34d399" min={0} max={100} height={44} />
              </div>
              <div>
                <div className="mb-1 text-[10px] text-rose-300">■ Geopolitical Tension (0–100)</div>
                <Sparkline data={report.pacing.tensionSeries} color="#fb7185" min={0} max={100} height={44} />
              </div>
            </div>
            {report.pacing.drivers.length > 0 ? (
              <ul className="space-y-1">
                {report.pacing.drivers.map((d) => (
                  <li
                    key={d.label}
                    className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-slate-950/65 px-2.5 py-1 text-[11px]"
                  >
                    <span className="font-semibold text-slate-100">{d.label}</span>
                    <span className="font-mono text-[10px] text-cyan-300">{d.impactText}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-slate-400">
                Build Clean Batch streaks and close optional contracts to see what drove your score.
              </p>
            )}
          </div>

          {/* Export Replay + Copy Seed */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
            <div className="text-xs text-cyan-300">{notice ?? 'Export your chronicle or share this deterministic seed.'}</div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopySeed}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-200 hover:border-cyan-400"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Seed
              </button>
              <button
                type="button"
                onClick={handleExportReplay}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-600/80 px-3 text-xs font-bold text-white hover:bg-cyan-500"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON Replay
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
