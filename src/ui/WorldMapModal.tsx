import React, { useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  Flame,
  Globe2,
  HelpCircle,
  Layers,
  Orbit,
  Plane,
  ShieldAlert,
  Ship,
  TrainFront,
  X,
} from 'lucide-react';
import type { MegaCorpState } from '../sim/corps';
import { isExpansionEnabled } from '../sim/expansions';
import { TRANSIT_LANES, type TransitLaneId } from '../sim/logistics';
import { ALL_REGION_LIST, REGIONS } from '../sim/regions';
import type { GameState, RegionId } from '../sim/types';
import { useModalAccessibility } from './useModalAccessibility';

export type WorldMapLens = 'strategic' | 'trade' | 'tension' | 'rivals';

interface RegionGeoNode {
  id: RegionId;
  x: number;
  y: number;
  continentLabel: string;
  climateBadge: string;
  orbital?: boolean;
}

const REGION_GEO: Record<RegionId, RegionGeoNode> = {
  'desert-subsidy': {
    id: 'desert-subsidy',
    x: 205,
    y: 235,
    continentLabel: 'Western Arid Basin',
    climateBadge: 'Solar Arcology',
  },
  'atlantic-corridor': {
    id: 'atlantic-corridor',
    x: 375,
    y: 195,
    continentLabel: 'North Atlantic Rim',
    climateBadge: 'Treaty Financial Hub',
  },
  'northern-hydro': {
    id: 'northern-hydro',
    x: 530,
    y: 108,
    continentLabel: 'Boreal Arctic Shield',
    climateBadge: 'Glacial Hydro Grid',
  },
  'alpine-quantum': {
    id: 'alpine-quantum',
    x: 545,
    y: 192,
    continentLabel: 'Central Alpine Ridge',
    climateBadge: 'Cryo-Quantum Enclave',
  },
  'pacific-island': {
    id: 'pacific-island',
    x: 785,
    y: 248,
    continentLabel: 'Pacific Rim Archipelago',
    climateBadge: 'Neon Harbor Megacity',
  },
  'lunar-ridge': {
    id: 'lunar-ridge',
    x: 842,
    y: 84,
    continentLabel: 'Cislunar South Pole',
    climateBadge: 'Hard-Vacuum Frontier',
    orbital: true,
  },
};

const CORP_HOME_REGION: Record<string, RegionId> = {
  formosa_foundry: 'pacific-island',
  kestrel_silicon: 'desert-subsidy',
  hana_semi: 'pacific-island',
  byteforge_fab: 'desert-subsidy',
  vanguard_litho: 'atlantic-corridor',
  nordic_minerals: 'northern-hydro',
  novacore_labs: 'desert-subsidy',
  aethermind: 'atlantic-corridor',
  stratacloud: 'atlantic-corridor',
  ironcrest_defense: 'desert-subsidy',
  aegis_orbital: 'lunar-ridge',
  lumen_photonics: 'alpine-quantum',
  helvetia_cryo: 'alpine-quantum',
  synapse_robotics: 'pacific-island',
  selene_foundry: 'lunar-ridge',
};

interface WorldMapModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onOpenFabipedia: (entryId: string) => void;
  onOpenEmpireTab: (tab: 'corps' | 'supply' | 'defense_space') => void;
  onSelectTransitLane: (lane: TransitLaneId) => void;
}

/**
 * Civilization-style interactive Strategic World & Cislunar Geopolitical Map.
 * Features hex-grid topography, 4 interactive map lenses, animated shipping arcs,
 * live tension/tariff heat zones, and clickable region + rival HQ pins.
 */
export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  state,
  onClose,
  onOpenFabipedia,
  onOpenEmpireTab,
  onSelectTransitLane,
}) => {
  const [lens, setLens] = useState<WorldMapLens>('strategic');
  const [focusedRegion, setFocusedRegion] = useState<RegionId>(state.regionId);
  useModalAccessibility(open, onClose);

  const frontierEnabled = isExpansionEnabled(state.enabledExpansions, 'exp1_frontier_horizons');
  const activeRegions = useMemo(
    () =>
      ALL_REGION_LIST.filter(
        (r) => frontierEnabled || (r.id !== 'alpine-quantum' && r.id !== 'lunar-ridge'),
      ),
    [frontierEnabled],
  );

  // Subtle decorative Civilization hex grid points across 960x440 world canvas
  const hexCells = useMemo(() => {
    const pts: { cx: number; cy: number; key: string }[] = [];
    const dx = 46;
    const dy = 40;
    for (let row = 0; row < 11; row++) {
      for (let col = 0; col < 21; col++) {
        const cx = 24 + col * dx + (row % 2 === 0 ? 0 : dx / 2);
        const cy = 22 + row * dy;
        pts.push({ cx, cy, key: `${col}_${row}` });
      }
    }
    return pts;
  }, []);

  if (!open) return null;

  const playerNode = REGION_GEO[state.regionId];
  const inspectedRegion = REGIONS[focusedRegion];
  const inspectedGeo = REGION_GEO[focusedRegion];
  const regionalCorps: MegaCorpState[] = state.corps.filter(
    (c) => (CORP_HOME_REGION[c.id] ?? 'pacific-island') === focusedRegion,
  );
  const regionalMaterials = state.supplyChain.filter((m) =>
    m.suppliers.some((s) => s.regionId === focusedRegion),
  );
  const activeLane = state.logistics.activeLane;
  const tensionColor =
    state.tension >= 70 ? '#fb7185' : state.tension >= 45 ? '#fbbf24' : '#34d399';
  const laneColor =
    activeLane === 'air_freight'
      ? '#38bdf8'
      : activeLane === 'ocean_container'
        ? '#60a5fa'
        : '#f59e0b';

  const makeHexPath = (cx: number, cy: number, r: number) => {
    const verts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      verts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    return `M ${verts.join(' L ')} Z`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Silicon Atlas and Cislunar World Map"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2.5 backdrop-blur-md sm:p-4"
    >
      <div className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-cyan-400/45 bg-[#070f1e] shadow-[0_24px_90px_rgba(0,0,0,0.85)]">
        {/* Top Map Header + Civilization Map Lens Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display-wafer text-sm font-black tracking-[0.14em] sm:text-base">
                GLOBAL SILICON ATLAS &amp; CISLUNAR MAP
              </h2>
              <p className="text-[11px] text-slate-400">
                HQ: <strong className="text-cyan-300">{REGIONS[state.regionId].name}</strong> ·
                Share <strong className="text-emerald-300">{state.marketShare.toFixed(1)}%</strong> ·
                Tension <strong style={{ color: tensionColor }}>{Math.round(state.tension)}/100</strong> ·
                Lane <strong className="text-amber-300">{TRANSIT_LANES[activeLane].name}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'strategic', label: 'Strategic', icon: Compass },
                { id: 'trade', label: 'Trade Routes', icon: Ship },
                { id: 'tension', label: 'Tension Heat', icon: Flame },
                { id: 'rivals', label: 'Rival Empires', icon: Building2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLens(item.id)}
                  className={`flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition ${
                    lens === item.id
                      ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                      : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close World Map"
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Body: Interactive SVG Civ World Map + Side Dossier Inspector */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_310px]">
          {/* Interactive Strategic Hex World Map */}
          <div className="relative flex flex-col justify-between bg-[radial-gradient(circle_at_45%_45%,#0d1f3a_0%,#050b16_78%)] p-3">
            <svg
              viewBox="0 0 960 440"
              className="h-auto w-full rounded-xl border border-cyan-500/20 bg-[#050d1a] shadow-inner"
              role="img"
              aria-label="Interactive Global Semiconductor Strategic Map"
            >
              <defs>
                <radialGradient id="oceanGlow" cx="50%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="#0f2544" />
                  <stop offset="100%" stopColor="#040914" />
                </radialGradient>
                <radialGradient id="lunarSphere" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="65%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </radialGradient>
                <filter id="glowSoft" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect width="960" height="440" fill="url(#oceanGlow)" />

              {/* Civilization-Style Strategic Hex Tile Mesh */}
              <g opacity="0.22" stroke="#38bdf8" strokeWidth="0.6" fill="none">
                {hexCells.map((h) => (
                  <path key={h.key} d={makeHexPath(h.cx, h.cy, 22)} />
                ))}
              </g>

              {/* Stylized Stylized Continental Plateaus (Original Vector Cartography) */}
              <g fill="#0e223b" stroke="#22d3ee" strokeOpacity="0.32" strokeWidth="1.2">
                {/* Western Americas / Desert Subsidy Belt */}
                <path d="M95,120 L235,98 L335,142 L318,225 L265,275 L230,368 L178,358 L148,265 L105,212 Z" />
                {/* Nordic Arctic Shield */}
                <path d="M462,62 L585,54 L636,105 L592,138 L485,134 Z" />
                {/* European / Atlantic & Alpine Basin */}
                <path d="M360,152 L475,146 L615,152 L645,214 L575,260 L470,256 L385,222 Z" />
                {/* Pacific / East Asia Foundry Rim & Island Arc */}
                <path d="M665,135 L825,145 L865,218 L820,315 L735,320 L675,248 Z" />
                <ellipse cx="812" cy="255" rx="34" ry="20" fill="#13314d" />
                {/* Southern Trade Continents */}
                <path d="M472,276 L585,278 L608,365 L522,402 L462,332 Z" opacity="0.72" />
                <path d="M755,342 L878,334 L896,396 L782,404 Z" opacity="0.72" />
              </g>

              {/* Equator & Latitude Grid */}
              <g stroke="#38bdf8" strokeOpacity="0.14" strokeDasharray="4 6" strokeWidth="0.9">
                <line x1="0" y1="220" x2="960" y2="220" />
                <line x1="0" y1="110" x2="960" y2="110" />
                <line x1="0" y1="330" x2="960" y2="330" />
              </g>

              {/* Cislunar Orbital Inset Frame (top-right) */}
              {frontierEnabled && (
                <g>
                  <circle
                    cx="842"
                    cy="84"
                    r="62"
                    fill="#040814"
                    stroke="#a78bfa"
                    strokeWidth="1.5"
                    strokeDasharray="5 3"
                  />
                  <circle cx="842" cy="84" r="28" fill="url(#lunarSphere)" stroke="#c4b5fd" strokeWidth="1.2" />
                  <text
                    x="842"
                    y="138"
                    textAnchor="middle"
                    fill="#c4b5fd"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    CISLUNAR ORBIT
                  </text>
                </g>
              )}

              {/* Live Animated Trade & Supply Shipping Arcs from Player HQ to All Other Corridors */}
              {activeRegions
                .filter((r) => r.id !== state.regionId)
                .map((r) => {
                  const dst = REGION_GEO[r.id];
                  const mx = (playerNode.x + dst.x) / 2;
                  const my = Math.min(playerNode.y, dst.y) - (dst.orbital ? 34 : 46);
                  const pathD = `M ${playerNode.x} ${playerNode.y} Q ${mx} ${my} ${dst.x} ${dst.y}`;
                  const isBlocked = state.tension >= 70 && r.id !== 'atlantic-corridor';
                  const strokeCol =
                    lens === 'tension'
                      ? isBlocked
                        ? '#fb7185'
                        : tensionColor
                      : dst.orbital
                        ? '#a78bfa'
                        : laneColor;
                  return (
                    <g key={`route_${r.id}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeCol}
                        strokeWidth={lens === 'trade' ? 2.6 : 1.7}
                        strokeOpacity={lens === 'trade' || lens === 'tension' ? 0.9 : 0.58}
                        strokeDasharray={dst.orbital ? '6 4' : '8 5'}
                      />
                      {/* Animated cargo pulse along arc */}
                      <circle r={lens === 'trade' ? 4 : 3} fill={strokeCol} filter="url(#glowSoft)">
                        <animateMotion dur={dst.orbital ? '4.8s' : '3.6s'} repeatCount="indefinite" path={pathD} />
                      </circle>
                    </g>
                  );
                })}

              {/* Interactive Corridor Hex Territory Nodes & Rival Badges */}
              {activeRegions.map((reg) => {
                const geo = REGION_GEO[reg.id];
                const isPlayer = reg.id === state.regionId;
                const isSelected = reg.id === focusedRegion;
                const corpsHere = state.corps.filter(
                  (c) => (CORP_HOME_REGION[c.id] ?? 'pacific-island') === reg.id,
                );
                const ownedHere = corpsHere.filter((c) => c.acquiredByPlayer).length;
                const distressedHere = corpsHere.some((c) => c.distressed && !c.acquiredByPlayer);

                const haloFill =
                  lens === 'tension'
                    ? reg.modifiers.tensionGrowthPerQuarter >= 1.0 || state.tension >= 70
                      ? 'rgba(251,113,133,0.28)'
                      : 'rgba(52,211,153,0.22)'
                    : lens === 'rivals'
                      ? ownedHere > 0
                        ? 'rgba(52,211,153,0.3)'
                        : distressedHere
                          ? 'rgba(251,191,36,0.3)'
                          : 'rgba(167,139,250,0.26)'
                      : isPlayer
                        ? 'rgba(34,211,238,0.28)'
                        : 'rgba(96,165,250,0.16)';

                const hexBorder = isPlayer
                  ? '#22d3ee'
                  : isSelected
                    ? '#fbbf24'
                    : geo.orbital
                      ? '#c084fc'
                      : '#60a5fa';

                return (
                  <g
                    key={reg.id}
                    className="cursor-pointer"
                    onClick={() => setFocusedRegion(reg.id)}
                  >
                    {/* Territory Hex Influence Ring */}
                    <path
                      d={makeHexPath(geo.x, geo.y, isPlayer ? 36 : 30)}
                      fill={haloFill}
                      stroke={hexBorder}
                      strokeWidth={isSelected || isPlayer ? 2.4 : 1.3}
                    />
                    {isPlayer && (
                      <circle
                        cx={geo.x}
                        cy={geo.y}
                        r="42"
                        fill="none"
                        stroke="#22d3ee"
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                        opacity="0.7"
                      />
                    )}
                    {/* Core Pin */}
                    <circle
                      cx={geo.x}
                      cy={geo.y}
                      r={isPlayer ? 9 : 7}
                      fill={isPlayer ? '#34d399' : reg.palette.accent}
                      stroke="#ffffff"
                      strokeWidth="2"
                      filter="url(#glowSoft)"
                    />
                    {/* Region Label Plate */}
                    <rect
                      x={geo.x - 66}
                      y={geo.y + 15}
                      width="132"
                      height="24"
                      rx="6"
                      fill="rgba(6,11,20,0.88)"
                      stroke={hexBorder}
                      strokeOpacity="0.65"
                      strokeWidth="1"
                    />
                    <text
                      x={geo.x}
                      y={geo.y + 26}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="9.5"
                      fontWeight="bold"
                    >
                      {reg.name}
                    </text>
                    <text
                      x={geo.x}
                      y={geo.y + 35}
                      textAnchor="middle"
                      fill={isPlayer ? '#34d399' : '#94a3b8'}
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {isPlayer
                        ? `PLAYER HQ · ${state.activeNode}`
                        : `${corpsHere.length} Corp${corpsHere.length === 1 ? '' : 's'}${distressedHere ? ' · M&A!' : ''}`}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Bottom Map Legend + Quick Transit Lane Switcher */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" /> Player Megafab HQ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-violet-400" /> Cislunar Frontier
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 bg-cyan-400" /> Active Freight Corridor
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="mr-1 text-[10px] font-bold uppercase text-slate-400">Transit:</span>
                {(
                  [
                    { id: 'air_freight', label: 'Air', icon: Plane },
                    { id: 'ocean_container', label: 'Ocean', icon: Ship },
                    { id: 'secure_rail', label: 'Rail', icon: TrainFront },
                  ] as const
                ).map((ln) => {
                  const Icon = ln.icon;
                  return (
                    <button
                      key={ln.id}
                      type="button"
                      onClick={() => onSelectTransitLane(ln.id)}
                      className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold ${
                        activeLane === ln.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3 w-3" /> {ln.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Regional Strategic Dossier */}
          <aside className="flex flex-col gap-3 border-t border-slate-800 bg-[#0b1322] p-4 lg:border-l lg:border-t-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  {inspectedGeo.orbital ? (
                    <Orbit className="h-4 w-4 text-violet-300" />
                  ) : (
                    <Layers className="h-4 w-4 text-cyan-300" />
                  )}
                  <span className="font-mono text-[10px] font-bold uppercase text-cyan-300">
                    {inspectedGeo.continentLabel} · {inspectedGeo.climateBadge}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-extrabold text-white">{inspectedRegion.name}</h3>
                <p className="mt-0.5 text-xs text-slate-300">{inspectedRegion.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenFabipedia(inspectedRegion.fabipediaId)}
                title="Read corridor dossier in Fabipedia"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-cyan-300 hover:border-cyan-400"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>

            {/* Strengths & Hazards */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-1.5 text-[11px]">
              <div className="font-bold uppercase tracking-wider text-emerald-300">Regional Advantages</div>
              {inspectedRegion.strengths.map((s) => (
                <div key={s} className="text-slate-200">• {s}</div>
              ))}
              <div className="pt-1 font-bold uppercase tracking-wider text-amber-300">Strategic Risks</div>
              {inspectedRegion.hazards.map((h) => (
                <div key={h} className="text-slate-300">• {h}</div>
              ))}
            </div>

            {/* Resident Mega-Corps */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Resident Corporations ({regionalCorps.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenEmpireTab('corps');
                  }}
                  className="text-[10.5px] font-bold text-amber-300 hover:underline"
                >
                  Open M&amp;A →
                </button>
              </div>
              {regionalCorps.length === 0 ? (
                <div className="text-xs text-slate-400">No headquarters stationed in this corridor.</div>
              ) : (
                <div className="space-y-1.5">
                  {regionalCorps.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/75 px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold text-white">{c.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {c.node} · {c.yieldPct}% · ${c.marketCapM}M
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                          c.acquiredByPlayer
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : c.distressed
                              ? 'bg-amber-500/25 text-amber-200'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {c.acquiredByPlayer ? 'OWNED' : c.distressed ? 'DISTRESSED' : c.posture}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Supply Origin Materials */}
            {regionalMaterials.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Upstream Supply Origins
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenEmpireTab('supply');
                    }}
                    className="text-[10.5px] font-bold text-cyan-300 hover:underline"
                  >
                    Supply Chain →
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {regionalMaterials.map((m) => (
                    <span
                      key={m.id}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        m.disruptedQuarters > 0
                          ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                          : 'border-slate-700 bg-slate-950 text-slate-200'
                      }`}
                    >
                      {m.disruptedQuarters > 0 ? '⚠ ' : ''}
                      {m.nickname}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {state.tension >= 70 && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/40 p-2.5 text-[11px] text-rose-200">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>High geopolitical tension ({Math.round(state.tension)}/100) is straining maritime export corridors.</span>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
