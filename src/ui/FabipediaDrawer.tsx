import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, Lock, Search, Sparkles, X } from 'lucide-react';
import {
  FABIPEDIA_BY_ID,
  FABIPEDIA_ENTRIES,
  FABIPEDIA_TABS,
  type FabipediaTab,
} from '../data/fabipedia';

interface FabipediaDrawerProps {
  open: boolean;
  focusEntryId: string | null;
  unlockedIds: readonly string[];
  onClose: () => void;
}

export const FabipediaDrawer: React.FC<FabipediaDrawerProps> = ({
  open,
  focusEntryId,
  unlockedIds,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<FabipediaTab>('buildings');
  const [selectedId, setSelectedId] = useState<string>(FABIPEDIA_ENTRIES[0]!.id);
  const [search, setSearch] = useState('');
  const [peekLocked, setPeekLocked] = useState(false);

  useEffect(() => {
    if (focusEntryId && FABIPEDIA_BY_ID[focusEntryId]) {
      const entry = FABIPEDIA_BY_ID[focusEntryId]!;
      setActiveTab(entry.tab);
      setSelectedId(entry.id);
    }
  }, [focusEntryId]);

  if (!open) return null;

  const unlockedSet = new Set(unlockedIds);
  const progressPct = Math.round((unlockedSet.size / FABIPEDIA_ENTRIES.length) * 100);

  const visibleEntries = FABIPEDIA_ENTRIES.filter((e) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        e.nickname.toLowerCase().includes(q) ||
        e.analogy.toLowerCase().includes(q)
      );
    }
    return e.tab === activeTab;
  });

  const activeEntry = FABIPEDIA_BY_ID[selectedId] ?? visibleEntries[0] ?? FABIPEDIA_ENTRIES[0]!;
  const isEntryUnlocked = unlockedSet.has(activeEntry.id) || peekLocked || focusEntryId === activeEntry.id;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-cyan-400/35 bg-[#0a1220] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/45 bg-cyan-500/15">
              <BookOpen className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">Fabipedia Encyclopedia</h2>
              <div className="flex items-center gap-2 text-[11px] text-slate-300">
                <span>
                  Discovered{' '}
                  <strong className="font-mono text-emerald-300">
                    {unlockedSet.size} / {FABIPEDIA_ENTRIES.length}
                  </strong>{' '}
                  ({progressPct}%)
                </span>
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-emerald-400" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPeekLocked((p) => !p)}
              title="Toggle Study Mode to read locked entries early"
              className={`flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold ${
                peekLocked
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {peekLocked ? 'Study Mode On' : 'Study Mode'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Fabipedia"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search + 4 Tabs */}
        <div className="border-b border-slate-800 px-4 py-2.5 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Laser Printer, EUV, Murphy Yield, UPW..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {FABIPEDIA_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveTab(tab.id);
                }}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === tab.id && !search
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split list + detail reader */}
        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-5">
          {/* Entry List */}
          <div className="max-h-44 overflow-y-auto border-b border-slate-800 p-2 sm:col-span-2 sm:max-h-none sm:border-b-0 sm:border-r space-y-1">
            {visibleEntries.map((entry) => {
              const found = unlockedSet.has(entry.id);
              const selected = activeEntry.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                    selected
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-transparent bg-slate-900/50 text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">
                      {found || peekLocked ? entry.title : '??? Undiscovered Entry'}
                    </div>
                    <div className="truncate text-[10px] text-cyan-300">
                      {found || peekLocked ? `“${entry.nickname}”` : 'Play to unlock'}
                    </div>
                  </div>
                  {!found && !peekLocked && <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
                </button>
              );
            })}
          </div>

          {/* Entry Detail */}
          <div className="overflow-y-auto p-4 sm:col-span-3">
            {isEntryUnlocked ? (
              <div className="space-y-3.5">
                <div>
                  <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                    {activeEntry.nickname}
                  </span>
                  <h3 className="mt-1.5 text-lg font-extrabold text-white">{activeEntry.title}</h3>
                </div>

                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Plain-English Analogy
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-50">
                    {activeEntry.analogy}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
                    How It Actually Works
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    {activeEntry.howItWorks}
                  </p>
                </div>

                <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-3">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-300">
                    In Wafer State (Game Rule)
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-violet-100">
                    {activeEntry.gameRule}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" /> Did You Know?
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-amber-50">
                    {activeEntry.didYouKnow}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <Lock className="h-10 w-10 text-slate-600" />
                <div className="mt-3 text-sm font-bold text-slate-200">Entry Not Discovered Yet</div>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Build new cleanroom structures, research breakthroughs, or navigate regional events to unlock this page—or enable <strong>Study Mode</strong> above to preview it anytime!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
