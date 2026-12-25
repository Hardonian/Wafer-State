import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  GraduationCap,
  Lock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FABIPEDIA_BY_ID,
  FABIPEDIA_ENTRIES,
  FABIPEDIA_TABS,
  type FabipediaTab,
} from '../data/fabipedia';
import {
  FABIPEDIA_QUIZ_BY_ID,
  type FabipediaRarity,
  validateQuizAnswer,
} from '../data/fabipediaQuiz';
import { useModalAccessibility } from './useModalAccessibility';

interface FabipediaDrawerProps {
  open: boolean;
  focusEntryId: string | null;
  unlockedIds: readonly string[];
  masteredQuizIds?: readonly string[];
  colorblindMode?: boolean;
  onMasterQuiz?: (entryId: string) => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<
  FabipediaRarity,
  { label: string; shape: string; badgeClass: string }
> = {
  primer: {
    label: 'Primer',
    shape: '●',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
  },
  specialist: {
    label: 'Specialist',
    shape: '▲',
    badgeClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
  },
  classified: {
    label: 'Classified',
    shape: '■',
    badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
  },
  frontier: {
    label: 'Frontier',
    shape: '◆',
    badgeClass: 'border-violet-400/50 bg-violet-500/20 text-violet-200',
  },
};

const CompletionRing: React.FC<{ pct: number; complete: boolean }> = ({ pct, complete }) => {
  const r = 7;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, pct)) / 100) * c;
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
      <circle cx="9" cy="9" r={r} fill="none" stroke="rgba(148,163,184,0.25)" strokeWidth="2.2" />
      <circle
        cx="9"
        cy="9"
        r={r}
        fill="none"
        stroke={complete ? '#34d399' : '#22d3ee'}
        strokeWidth="2.2"
        strokeDasharray={c}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 9 9)"
      />
    </svg>
  );
};

export const FabipediaDrawer: React.FC<FabipediaDrawerProps> = ({
  open,
  focusEntryId,
  unlockedIds,
  masteredQuizIds = [],
  colorblindMode = false,
  onMasterQuiz,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<FabipediaTab>('buildings');
  const [selectedId, setSelectedId] = useState<string>(FABIPEDIA_ENTRIES[0]!.id);
  const [search, setSearch] = useState('');
  const [peekLocked, setPeekLocked] = useState(false);
  const [quizGuess, setQuizGuess] = useState<Record<string, number>>({});
  useModalAccessibility(open, onClose);

  useEffect(() => {
    if (focusEntryId && FABIPEDIA_BY_ID[focusEntryId]) {
      const entry = FABIPEDIA_BY_ID[focusEntryId]!;
      setActiveTab(entry.tab);
      setSelectedId(entry.id);
    }
  }, [focusEntryId]);

  const unlockedSet = useMemo(() => new Set(unlockedIds), [unlockedIds]);
  const masteredSet = useMemo(() => new Set(masteredQuizIds), [masteredQuizIds]);

  const tabStats = useMemo(() => {
    const map: Record<FabipediaTab, { found: number; total: number; pct: number }> = {
      buildings: { found: 0, total: 0, pct: 0 },
      tech: { found: 0, total: 0, pct: 0 },
      regions: { found: 0, total: 0, pct: 0 },
      events: { found: 0, total: 0, pct: 0 },
      corps_space: { found: 0, total: 0, pct: 0 },
      silicon_supply: { found: 0, total: 0, pct: 0 },
    };
    for (const e of FABIPEDIA_ENTRIES) {
      map[e.tab].total++;
      if (unlockedSet.has(e.id)) map[e.tab].found++;
    }
    for (const k of Object.keys(map) as FabipediaTab[]) {
      const s = map[k];
      s.pct = s.total > 0 ? Math.round((s.found / s.total) * 100) : 0;
    }
    return map;
  }, [unlockedSet]);

  if (!open) return null;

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
  const isEntryUnlocked =
    unlockedSet.has(activeEntry.id) || peekLocked || focusEntryId === activeEntry.id;
  const quizCard = FABIPEDIA_QUIZ_BY_ID[activeEntry.id];
  const rarityMeta = RARITY_STYLES[quizCard?.rarity ?? 'primer'];
  const isQuizMastered = masteredSet.has(activeEntry.id);
  const chosenOption = quizGuess[activeEntry.id];
  const evalResult =
    chosenOption !== undefined ? validateQuizAnswer(activeEntry.id, chosenOption) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fabipedia Field Codex"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] flex justify-end bg-slate-950/75 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-cyan-400/35 bg-[#0a1220] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/45 bg-cyan-500/15">
              <BookOpen className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-white">Fabipedia Field Codex</h2>
                {masteredSet.size > 0 && (
                  <span
                    aria-label={`Scholar Mastery: ${masteredSet.size} quizzes solved`}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-extrabold text-amber-200"
                  >
                    <GraduationCap className="h-3 w-3" />
                    Scholar ★ {masteredSet.size}
                  </span>
                )}
              </div>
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
              aria-pressed={peekLocked}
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

        {/* Search + 6 Category Tabs with SVG Completion Rings */}
        <div className="space-y-2 border-b border-slate-800 px-4 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search Fabipedia Codex"
              placeholder="Search Laser Printer, EUV, Murphy Yield, UPW..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {FABIPEDIA_TABS.map((tab) => {
              const st = tabStats[tab.id];
              const complete = st.found >= st.total && st.total > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setActiveTab(tab.id);
                  }}
                  aria-pressed={activeTab === tab.id && !search}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                    activeTab === tab.id && !search
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  <CompletionRing pct={st.pct} complete={complete} />
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10px] text-slate-300">
                    {st.found}/{st.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Split list + detail reader */}
        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-5">
          {/* Entry List */}
          <div className="max-h-44 space-y-1 overflow-y-auto border-b border-slate-800 p-2 sm:col-span-2 sm:max-h-none sm:border-b-0 sm:border-r">
            {visibleEntries.map((entry) => {
              const found = unlockedSet.has(entry.id);
              const selected = activeEntry.id === entry.id;
              const qCard = FABIPEDIA_QUIZ_BY_ID[entry.id];
              const rStyle = RARITY_STYLES[qCard?.rarity ?? 'primer'];
              const mastered = masteredSet.has(entry.id);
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
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold">
                        {found || peekLocked ? entry.title : '??? Undiscovered Entry'}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 truncate text-[10px] text-cyan-300">
                      <span>{found || peekLocked ? `“${entry.nickname}”` : 'Play to unlock'}</span>
                      {(found || peekLocked) && (
                        <span className="font-mono text-[9px] text-slate-400">
                          · {rStyle.shape} {rStyle.label}
                        </span>
                      )}
                    </div>
                  </div>
                  {mastered ? (
                    <span
                      title="Quick Quiz Mastered"
                      aria-label="Quiz Mastered"
                      className="shrink-0 font-mono text-xs font-extrabold text-amber-300"
                    >
                      ★
                    </span>
                  ) : !found && !peekLocked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Entry Detail + Optional Quick Quiz Flashcard */}
          <div className="overflow-y-auto p-4 sm:col-span-3">
            {isEntryUnlocked ? (
              <div className="space-y-3.5">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                      {activeEntry.nickname}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase ${rarityMeta.badgeClass}`}
                    >
                      {rarityMeta.shape} {rarityMeta.label}
                    </span>
                    {quizCard && (
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {quizCard.milestoneTag}
                      </span>
                    )}
                    {isQuizMastered && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                        <Award className="h-3 w-3" /> Mastered ★
                      </span>
                    )}
                  </div>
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

                {/* Optional Non-Blocking 1-Question Quick Quiz Flashcard */}
                {quizCard && (
                  <div
                    aria-label="Optional Quick Quiz Flashcard"
                    className="rounded-xl border border-cyan-400/40 bg-slate-900/90 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-cyan-300">
                        <GraduationCap className="h-3.5 w-3.5 text-amber-300" />
                        Optional Quick Quiz · {isQuizMastered ? 'Scholar Mastered ★' : '+45 Director XP'}
                      </div>
                      <span className="text-[10px] text-slate-400">Skip anytime</span>
                    </div>
                    <p className="text-xs font-bold leading-snug text-white">
                      {quizCard.question}
                    </p>
                    <div className="space-y-1.5">
                      {quizCard.options.map((opt, idx) => {
                        const picked = chosenOption === idx;
                        const isRightChoice = idx === quizCard.correctIndex;
                        const showCorrect =
                          (isQuizMastered || (evalResult && evalResult.correct)) && isRightChoice;
                        const showWrong = picked && evalResult && !evalResult.correct;
                        const shapeGlyph = idx === 0 ? '●' : idx === 1 ? '▲' : '◆';
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={Boolean(picked || showCorrect)}
                            onClick={() => {
                              setQuizGuess((prev) => ({ ...prev, [activeEntry.id]: idx }));
                              const check = validateQuizAnswer(activeEntry.id, idx);
                              if (check.correct && !isQuizMastered) {
                                onMasterQuiz?.(activeEntry.id);
                              }
                            }}
                            className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                              showCorrect
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100 font-semibold'
                                : showWrong
                                  ? 'border-rose-400/70 bg-rose-950/60 text-rose-200'
                                  : 'border-slate-700 bg-slate-950/80 text-slate-200 hover:border-cyan-400/60'
                            }`}
                          >
                            <span className="mt-0.5 shrink-0 font-mono text-[10.5px] font-extrabold text-cyan-300">
                              {colorblindMode ? `${shapeGlyph} ` : ''}
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span className="flex-1 leading-snug">{opt}</span>
                            {showCorrect && (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {(evalResult || isQuizMastered) && (
                      <div
                        role="status"
                        className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed ${
                          isQuizMastered || evalResult?.correct
                            ? 'border-emerald-400/45 bg-emerald-950/50 text-emerald-200'
                            : 'border-amber-400/45 bg-amber-950/50 text-amber-200'
                        }`}
                      >
                        <strong>
                          {isQuizMastered || evalResult?.correct
                            ? '★ Correct! '
                            : 'Not quite — try another choice! '}
                        </strong>
                        {quizCard.explanation}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <Lock className="h-10 w-10 text-slate-600" />
                <div className="mt-3 text-sm font-bold text-slate-200">
                  Entry Not Discovered Yet
                </div>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Build new cleanroom structures, research breakthroughs, or navigate regional
                  events to unlock this page—or enable <strong>Study Mode</strong> above to preview
                  it anytime!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FabipediaDrawer;
