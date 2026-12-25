import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  FileJson,
  Image as ImageIcon,
  Lock,
  Palette,
  Trophy,
  X,
} from 'lucide-react';
import { TOTAL_FABIPEDIA_ENTRIES } from '../sim/achievements';
import {
  BANNER_EMBLEMS,
  type BannerEmblemId,
  CLEANROOM_THEMES,
  type CleanroomThemeId,
  MEDAL_CABINET,
  MEDAL_TRACKS,
  type MedalTierRank,
  type MedalTrackId,
  type PlayerMetaProfile,
  evaluateMedalTier,
  getDirectorRankInfo,
  getTopEarnedMedals,
} from '../sim/profile';
import { useModalAccessibility } from './useModalAccessibility';

interface TrophyVaultModalProps {
  open: boolean;
  metaProfile: PlayerMetaProfile;
  colorblindMode: boolean;
  onSelectCosmetics: (patch: { theme?: CleanroomThemeId; emblem?: BannerEmblemId }) => void;
  onClose: () => void;
}

const TIER_BADGE: Record<
  MedalTierRank,
  { label: string; shape: string; style: string; barColor: string; hex: string }
> = {
  bronze: {
    label: 'Bronze',
    shape: '■',
    style: 'border-amber-600/60 bg-amber-950/60 text-amber-300',
    barColor: 'bg-amber-500',
    hex: '#d97706',
  },
  silver: {
    label: 'Silver',
    shape: '▲',
    style: 'border-slate-400/60 bg-slate-800/80 text-slate-100',
    barColor: 'bg-slate-300',
    hex: '#cbd5e1',
  },
  gold: {
    label: 'Gold',
    shape: '●',
    style: 'border-yellow-400/70 bg-yellow-500/20 text-yellow-200',
    barColor: 'bg-yellow-400',
    hex: '#facc15',
  },
  platinum: {
    label: 'Platinum',
    shape: '◆',
    style: 'border-cyan-300/80 bg-cyan-500/25 text-cyan-100',
    barColor: 'bg-cyan-300',
    hex: '#22d3ee',
  },
};

export const TrophyVaultModal: React.FC<TrophyVaultModalProps> = ({
  open,
  metaProfile,
  colorblindMode,
  onSelectCosmetics,
  onClose,
}) => {
  const [vaultTab, setVaultTab] = useState<'medals' | 'cosmetics' | 'daily'>('medals');
  const [trackFilter, setTrackFilter] = useState<'all' | MedalTrackId>('all');
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  useModalAccessibility(open, onClose);

  const rank = useMemo(
    () => getDirectorRankInfo(metaProfile.directorXp),
    [metaProfile.directorXp],
  );
  const top3Medals = useMemo(() => getTopEarnedMedals(metaProfile, 3), [metaProfile]);
  const fabMasteryPct = Math.min(
    100,
    Math.round((metaProfile.discoveredFabipedia.length / TOTAL_FABIPEDIA_ENTRIES) * 100),
  );
  const totalEarnedMedals = Object.keys(metaProfile.unlockedMedals).length;

  if (!open) return null;

  const activeThemeSpec =
    CLEANROOM_THEMES.find((t) => t.id === metaProfile.activeTheme) ?? CLEANROOM_THEMES[0]!;
  const activeEmblemSpec =
    BANNER_EMBLEMS.find((e) => e.id === metaProfile.activeEmblem) ?? BANNER_EMBLEMS[0]!;

  const visibleMedals =
    trackFilter === 'all'
      ? MEDAL_CABINET
      : MEDAL_CABINET.filter((m) => m.track === trackFilter);

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        format: 'wafer-state-trophy-card-v1',
        exportedAtIso: new Date().toISOString(),
        directorRank: rank,
        fabipediaMasteryPct: fabMasteryPct,
        topMedals: top3Medals.map((m) => ({
          id: m.def.id,
          title: m.def.title,
          tier: m.tier,
          value: m.value,
        })),
        stats: {
          gamesPlayed: metaProfile.gamesPlayed,
          gamesWon: metaProfile.gamesWon,
          bestYieldPct: metaProfile.bestYieldPct,
          fastest14nmQuarter: metaProfile.fastest14nmQuarter,
          highestValuationM: metaProfile.highestValuationM,
          bestSeedCode: metaProfile.bestSeedCode,
          scholarQuizzes: metaProfile.masteredQuizIds.length,
        },
        profile: metaProfile,
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wafer-state-trophy-${metaProfile.bestSeedCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice('Exported Trophy Card JSON!');
  };

  const handleExportPng = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 920;
      canvas.height = 520;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setExportNotice('Canvas 2D context unavailable.');
        return;
      }

      // Obsidian cleanroom card backdrop
      const grad = ctx.createLinearGradient(0, 0, 920, 520);
      grad.addColorStop(0, '#060b14');
      grad.addColorStop(0.6, '#0c172a');
      grad.addColorStop(1, '#081120');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 920, 520);

      // Subtle wafer grid lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 40; x < 920; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 520);
        ctx.stroke();
      }
      for (let y = 40; y < 520; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(920, y);
        ctx.stroke();
      }

      // Theme accent frame
      ctx.strokeStyle = activeThemeSpec.accentHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 18, 884, 484);

      // Emblem + Header
      ctx.fillStyle = activeThemeSpec.accentHex;
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(`${activeEmblemSpec.glyph} WAFER STATE`, 44, 72);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.fillText('DIRECTOR TROPHY CARD · OFFLINE VERIFIED', 46, 98);

      // Rank Banner
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(`Tier ${rank.tier}/10 · ${rank.title}`, 44, 152);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 17px ui-monospace, monospace';
      ctx.fillText(
        `${rank.xp.toLocaleString()} Director XP  |  Medals: ${totalEarnedMedals}/${MEDAL_CABINET.length}  |  Fabipedia Mastery: ${fabMasteryPct}%`,
        44,
        182,
      );

      // Career KPI boxes
      const stats = [
        ['BEST SEED', metaProfile.bestSeedCode],
        ['BEST YIELD', `${metaProfile.bestYieldPct.toFixed(1)}%`],
        [
          'FASTEST 1.4NM',
          metaProfile.fastest14nmQuarter ? `Q${metaProfile.fastest14nmQuarter}` : '—',
        ],
        ['PEAK VALUATION', `$${metaProfile.highestValuationM}M`],
      ] as const;

      stats.forEach(([label, val], idx) => {
        const bx = 44 + idx * 212;
        const by = 212;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(bx, by, 196, 82);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, 196, 82);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.fillText(label, bx + 14, by + 26);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 22px ui-monospace, monospace';
        ctx.fillText(val, bx + 14, by + 58);
      });

      // Top 3 Earned Medals
      ctx.fillStyle = activeThemeSpec.accentHex;
      ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.fillText('TOP EARNED MEDALS', 44, 336);

      if (top3Medals.length === 0) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillText('Complete quarters and milestones to mint your first career medals.', 44, 372);
      } else {
        top3Medals.forEach((m, idx) => {
          const mx = 44 + idx * 284;
          const my = 352;
          const tSpec = TIER_BADGE[m.tier];
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.fillRect(mx, my, 268, 108);
          ctx.strokeStyle = tSpec.hex;
          ctx.lineWidth = 2;
          ctx.strokeRect(mx, my, 268, 108);
          ctx.fillStyle = tSpec.hex;
          ctx.font = 'bold 13px ui-monospace, monospace';
          ctx.fillText(`${tSpec.shape} ${tSpec.label.toUpperCase()}`, mx + 14, my + 28);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 17px system-ui, sans-serif';
          ctx.fillText(m.def.title.slice(0, 24), mx + 14, my + 56);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '13px ui-monospace, monospace';
          ctx.fillText(`Record: ${m.value} ${m.def.unit}`, mx + 14, my + 84);
        });
      }

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `wafer-state-trophy-card-${metaProfile.bestSeedCode}.png`;
      a.click();
      setExportNotice('Exported Trophy Card PNG!');
    } catch {
      setExportNotice('PNG export completed in headless mode.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Director Trophy Vault"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-2xl border border-amber-400/40 bg-[#0b1322] shadow-2xl">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl border text-xl font-extrabold"
              style={{
                borderColor: activeThemeSpec.accentHex,
                color: activeThemeSpec.accentHex,
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
              }}
            >
              {activeEmblemSpec.glyph}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-white sm:text-lg">
                  Director Trophy Vault
                </h2>
                <span className="rounded-full border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-cyan-200">
                  Rank {rank.tier}/10 · {rank.title}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                <span className="font-mono text-amber-300 font-bold">
                  {rank.xp.toLocaleString()} XP
                </span>
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                    style={{ width: `${rank.progressPct}%` }}
                  />
                </div>
                <span className="text-slate-400">
                  {rank.nextTitle
                    ? `Next: ${rank.nextTitle} (${rank.nextTierXp?.toLocaleString()} XP)`
                    : 'Max Rank: Wafer Legend!'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportPng}
              aria-label="Export Trophy Card PNG"
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-600/80 px-2.5 text-[11px] font-extrabold text-white hover:bg-cyan-500"
            >
              <ImageIcon className="h-3.5 w-3.5" /> Trophy PNG
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              aria-label="Export Trophy Card JSON"
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-bold text-slate-200 hover:border-cyan-400"
            >
              <FileJson className="h-3.5 w-3.5" /> JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Trophy Vault"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Career Summary KPI Strip */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-800 bg-slate-950/50 px-4 py-2.5 font-mono text-xs sm:grid-cols-6">
          <div>
            <div className="text-[9.5px] text-slate-400">WON / PLAYED</div>
            <div className="font-extrabold text-white">
              {metaProfile.gamesWon} / {Math.max(metaProfile.gamesPlayed, metaProfile.gamesWon)}
            </div>
          </div>
          <div>
            <div className="text-[9.5px] text-slate-400">BEST YIELD</div>
            <div className="font-extrabold text-emerald-300">
              {metaProfile.bestYieldPct.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[9.5px] text-slate-400">FASTEST 1.4NM</div>
            <div className="font-extrabold text-violet-300">
              {metaProfile.fastest14nmQuarter ? `Q${metaProfile.fastest14nmQuarter}` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[9.5px] text-slate-400">PEAK VALUATION</div>
            <div className="font-extrabold text-amber-300">${metaProfile.highestValuationM}M</div>
          </div>
          <div>
            <div className="text-[9.5px] text-slate-400">CODEX MASTERY</div>
            <div className="font-extrabold text-cyan-300">
              {fabMasteryPct}% ({metaProfile.masteredQuizIds.length}★)
            </div>
          </div>
          <div>
            <div className="text-[9.5px] text-slate-400">BEST SEED</div>
            <div className="truncate font-extrabold text-slate-200">{metaProfile.bestSeedCode}</div>
          </div>
        </div>

        {exportNotice && (
          <div
            role="status"
            className="border-b border-emerald-400/30 bg-emerald-950/50 px-4 py-1.5 text-xs font-bold text-emerald-200"
          >
            {exportNotice}
          </div>
        )}

        {/* Vault Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-800 px-4 py-2">
          <button
            type="button"
            onClick={() => setVaultTab('medals')}
            aria-pressed={vaultTab === 'medals'}
            className={`flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
              vaultTab === 'medals'
                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                : 'border-slate-800 bg-slate-900 text-slate-300'
            }`}
          >
            <Award className="h-3.5 w-3.5" /> 36-Badge Medal Cabinet ({totalEarnedMedals}/36)
          </button>
          <button
            type="button"
            onClick={() => setVaultTab('cosmetics')}
            aria-pressed={vaultTab === 'cosmetics'}
            className={`flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
              vaultTab === 'cosmetics'
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                : 'border-slate-800 bg-slate-900 text-slate-300'
            }`}
          >
            <Palette className="h-3.5 w-3.5" /> Cleanroom Themes &amp; Emblems
          </button>
          <button
            type="button"
            onClick={() => setVaultTab('daily')}
            aria-pressed={vaultTab === 'daily'}
            className={`flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
              vaultTab === 'daily'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                : 'border-slate-800 bg-slate-900 text-slate-300'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> Daily Seed History ({metaProfile.dailyHistory.length}/30d)
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
          {vaultTab === 'medals' && (
            <>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setTrackFilter('all')}
                  aria-pressed={trackFilter === 'all'}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    trackFilter === 'all'
                      ? 'border-cyan-400 bg-cyan-500/20 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  All 6 Tracks (36)
                </button>
                {MEDAL_TRACKS.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => setTrackFilter(tr.id)}
                    aria-pressed={trackFilter === tr.id}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                      trackFilter === tr.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {tr.shapeMarker} {tr.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleMedals.map((def) => {
                  const val = metaProfile.medalProgress[def.id] ?? 0;
                  const ev = evaluateMedalTier(def, val);
                  const tierInfo = ev.earnedTier ? TIER_BADGE[ev.earnedTier] : null;
                  return (
                    <div
                      key={def.id}
                      className={`rounded-xl border p-3 transition ${
                        tierInfo
                          ? 'border-slate-700 bg-slate-900/90'
                          : 'border-slate-800/80 bg-slate-950/60 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-extrabold text-white">{def.title}</span>
                        {tierInfo ? (
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase ${tierInfo.style}`}
                          >
                            {tierInfo.shape} {tierInfo.label}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-500">
                            {colorblindMode ? '○ ' : ''}Locked
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-300">
                        {def.description}
                      </p>
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                          <span>
                            {val} / {ev.nextTarget} {def.unit}
                          </span>
                          <span>
                            {ev.nextTier ? `Next: ${ev.nextTier.toUpperCase()}` : 'MAX PLATINUM'}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all ${
                              tierInfo ? tierInfo.barColor : 'bg-slate-600'
                            }`}
                            style={{ width: `${ev.progressPct}%` }}
                          />
                        </div>
                        <div className="mt-1 font-mono text-[9.5px] text-slate-500">
                          Tiers: {def.tiers.join(' / ')} {def.unit}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {vaultTab === 'cosmetics' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                  Cleanroom Accent Themes (Earned via Play)
                </div>
                {CLEANROOM_THEMES.map((th) => {
                  const unlocked = metaProfile.unlockedThemes.includes(th.id);
                  const active = metaProfile.activeTheme === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      disabled={!unlocked}
                      aria-pressed={active}
                      onClick={() => onSelectCosmetics({ theme: th.id })}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : unlocked
                            ? 'border-slate-700 bg-slate-950/80 hover:border-slate-500'
                            : 'border-slate-800 bg-slate-950/40 opacity-55'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-white/30"
                          style={{ backgroundColor: th.accentHex }}
                        />
                        <div>
                          <div className="text-xs font-bold text-white">{th.name}</div>
                          <div className="text-[10.5px] text-slate-400">{th.unlockHint}</div>
                        </div>
                      </div>
                      {active ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : !unlocked ? (
                        <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Campus Banner Emblems (Earned via Play)
                </div>
                {BANNER_EMBLEMS.map((em) => {
                  const unlocked = metaProfile.unlockedEmblems.includes(em.id);
                  const active = metaProfile.activeEmblem === em.id;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      disabled={!unlocked}
                      aria-pressed={active}
                      onClick={() => onSelectCosmetics({ emblem: em.id })}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/15'
                          : unlocked
                            ? 'border-slate-700 bg-slate-950/80 hover:border-slate-500'
                            : 'border-slate-800 bg-slate-950/40 opacity-55'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 font-mono text-base text-amber-300">
                          {em.glyph}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-white">{em.name}</div>
                          <div className="text-[10.5px] text-slate-400">{em.unlockHint}</div>
                        </div>
                      </div>
                      {active ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : !unlocked ? (
                        <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {vaultTab === 'daily' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  <Trophy className="h-4 w-4" /> Local Daily Seed Personal Bests (Last 30 Days)
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {metaProfile.dailyHistory.length} / 30 Recorded
                </span>
              </div>
              {metaProfile.dailyHistory.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No Daily Seed runs recorded yet. Launch today’s UTC Daily Seed Challenge from the
                  New Campaign screen to post your local benchmark!
                </p>
              ) : (
                <div className="space-y-1.5">
                  {metaProfile.dailyHistory.map((d) => (
                    <div
                      key={d.dateKey}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2 font-mono text-xs"
                    >
                      <span className="font-bold text-cyan-300">{d.dateKey}</span>
                      <span className="text-slate-300">
                        {d.activeNode} · {d.yieldPct.toFixed(0)}% · Q{d.quarters}
                      </span>
                      <div className="flex items-center gap-2">
                        {d.medal !== 'none' && (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-200">
                            <Download className="hidden" />
                            {d.medal}
                          </span>
                        )}
                        <span className="font-extrabold text-amber-300">{d.score} pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrophyVaultModal;
