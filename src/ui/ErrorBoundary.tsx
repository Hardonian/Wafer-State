import React from 'react';
import { AlertTriangle, Download, Grid2x2, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  STORAGE_KEY_BACKUP,
  STORAGE_KEY_PROFILE,
  STORAGE_KEY_SAVE,
} from '../sim/save';

interface ErrorBoundaryProps {
  scope: 'app' | 'campus3d';
  onFallbackTo2D?: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  showTechDetails: boolean;
  statusNote: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      showTechDetails: false,
      statusNote: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(_error: Error): void {
    // Intentionally kept offline with zero telemetry phone-home.
  }

  private handleExportEmergencySave = () => {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY_SAVE) ??
        window.localStorage.getItem(STORAGE_KEY_BACKUP);
      if (!raw) {
        this.setState({ statusNote: 'No local save snapshot was found on this device yet.' });
        return;
      }
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wafer-state-emergency-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.setState({ statusNote: 'Emergency save JSON exported safely!' });
    } catch {
      this.setState({ statusNote: 'Browser storage was blocked; try Reload UI.' });
    }
  };

  private handleResetSafePreset = () => {
    try {
      const rawProf = window.localStorage.getItem(STORAGE_KEY_PROFILE);
      const prof = rawProf ? (JSON.parse(rawProf) as Record<string, unknown>) : {};
      prof.preferredViewMode = '2d';
      prof.reducedMotionOverride = true;
      window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(prof));
      const backup = window.localStorage.getItem(STORAGE_KEY_BACKUP);
      if (backup) {
        window.localStorage.setItem(STORAGE_KEY_SAVE, backup);
      }
    } catch {
      // Safe fallback
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const is3dScope = this.props.scope === 'campus3d';

    return (
      <div
        role="alert"
        className="flex h-full w-full items-center justify-center bg-[#060b14] p-4 text-slate-100"
      >
        <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-[#0b1322] p-5 shadow-2xl space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300">
              {is3dScope ? <AlertTriangle className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {is3dScope ? '3D Cleanroom Viewport Paused' : 'Cleanroom Recovery Mode'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {is3dScope
                  ? 'Your browser GPU interrupted the 3D campus canvas. Your campaign progress is safe—switch to crisp 2D Blueprint Mode or retry 3D.'
                  : 'Wafer State ran into an unexpected display hiccup. Your auto-saved campus and Fabipedia discoveries remain protected on-device.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {is3dScope && this.props.onFallbackTo2D ? (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  this.props.onFallbackTo2D?.();
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-600 px-3 text-xs font-extrabold text-white hover:bg-cyan-500"
              >
                <Grid2x2 className="h-4 w-4" /> Switch to Safe 2D
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                if (is3dScope) {
                  this.setState({ hasError: false, errorMessage: '' });
                } else {
                  window.location.reload();
                }
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-600/25 px-3 text-xs font-extrabold text-emerald-100 hover:bg-emerald-600/40"
            >
              <RotateCcw className="h-4 w-4" /> {is3dScope ? 'Retry 3D View' : 'Reload UI'}
            </button>

            <button
              type="button"
              onClick={this.handleExportEmergencySave}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-200 hover:border-cyan-400"
            >
              <Download className="h-4 w-4" /> Export Emergency Save
            </button>

            <button
              type="button"
              onClick={this.handleResetSafePreset}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
            >
              Reset to Safe Preset
            </button>
          </div>

          {this.state.statusNote && (
            <div className="rounded-lg border border-cyan-400/35 bg-cyan-950/50 px-3 py-2 text-xs text-cyan-200">
              {this.state.statusNote}
            </div>
          )}

          <div className="border-t border-slate-800 pt-2">
            <button
              type="button"
              onClick={() => this.setState((s) => ({ showTechDetails: !s.showTechDetails }))}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-200"
            >
              {this.state.showTechDetails ? 'Hide' : 'Show'} technical summary
            </button>
            {this.state.showTechDetails && (
              <div className="mt-1.5 rounded-lg bg-slate-950 p-2 font-mono text-[10.5px] text-slate-400 break-words">
                {this.state.errorMessage}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}
