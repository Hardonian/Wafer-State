import React from 'react';

interface WaferTitleWordmarkProps {
  variant?: 'hero' | 'compact';
  subtitle?: string;
}

/**
 * Custom offline geometric semiconductor display typeface wordmark ("WAFER STATE").
 * Uses crisp angular beveled vector strokes + metallic titanium-cyan gradients —
 * zero external font CDNs, razor-sharp at 4K and mobile.
 */
export const WaferTitleWordmark: React.FC<WaferTitleWordmarkProps> = ({
  variant = 'hero',
  subtitle,
}) => {
  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-2 select-none">
        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/60 bg-gradient-to-br from-slate-900 via-cyan-950/80 to-indigo-950 shadow-[0_0_14px_rgba(34,211,238,0.28)]">
          <svg viewBox="0 0 36 36" className="h-6 w-6" aria-hidden="true">
            <defs>
              <linearGradient id="wfHexCompact" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="55%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            <polygon
              points="18,2 32,10 32,26 18,34 4,26 4,10"
              fill="rgba(14,116,144,0.25)"
              stroke="url(#wfHexCompact)"
              strokeWidth="2.2"
            />
            <rect x="11" y="11" width="14" height="14" rx="2" fill="none" stroke="#e0f2fe" strokeWidth="1.5" />
            <path d="M18 5v6M18 25v6M5 18h6M25 18h6" stroke="#22d3ee" strokeWidth="1.4" />
            <circle cx="18" cy="18" r="2.6" fill="#34d399" />
          </svg>
        </div>
        <div className="leading-none">
          <span className="font-display-wafer block text-[13px] font-black tracking-[0.16em] whitespace-nowrap">
            WAFER<span className="text-cyan-300">·</span>STATE
          </span>
          {subtitle && (
            <span className="mt-0.5 block font-mono text-[9.5px] font-semibold text-cyan-300/95 whitespace-nowrap">
              {subtitle}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3.5 select-none">
      {/* Iridescent Silicon Wafer Monogram */}
      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/60 bg-gradient-to-br from-slate-900 via-cyan-950/75 to-violet-950/90 shadow-[0_0_28px_rgba(34,211,238,0.3)]">
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <defs>
            <linearGradient id="wfMonoGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="45%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
          <polygon
            points="32,3 57,17 57,47 32,61 7,47 7,17"
            fill="rgba(8,47,73,0.55)"
            stroke="url(#wfMonoGrad)"
            strokeWidth="2.8"
          />
          <polygon
            points="32,12 49,22 49,42 32,52 15,42 15,22"
            fill="rgba(56,189,248,0.12)"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
          <rect x="23" y="23" width="18" height="18" rx="2.5" fill="rgba(167,139,250,0.22)" stroke="#f8fafc" strokeWidth="1.8" />
          <path d="M32 7v12M32 45v12M9 32h11M44 32h11" stroke="#67e8f9" strokeWidth="2" />
          <circle cx="32" cy="32" r="4" fill="#34d399" />
        </svg>
      </div>

      {/* Custom Geometric Beveled Display SVG Wordmark */}
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <svg
            viewBox="0 0 368 42"
            className="h-7 w-auto sm:h-8"
            role="img"
            aria-label="WAFER STATE"
          >
            <defs>
              <linearGradient id="wfTitleMetal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="48%" stopColor="#bae6fd" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
              <linearGradient id="wfTitleAccent" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="55%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            {/* W */}
            <path d="M4 6 L12 36 L19 18 L26 36 L34 6" fill="none" stroke="url(#wfTitleMetal)" strokeWidth="4.4" strokeLinecap="square" strokeLinejoin="bevel" />
            {/* A (chamfered semiconductor chevron) */}
            <path d="M44 36 L55 6 L66 36 M48 26 L62 26" fill="none" stroke="url(#wfTitleMetal)" strokeWidth="4.2" strokeLinecap="square" strokeLinejoin="bevel" />
            {/* F */}
            <path d="M78 36 L78 6 L98 6 M78 20 L93 20" fill="none" stroke="url(#wfTitleMetal)" strokeWidth="4.2" strokeLinecap="square" />
            {/* E */}
            <path d="M128 6 L108 6 L108 36 L128 36 M108 21 L123 21" fill="none" stroke="url(#wfTitleMetal)" strokeWidth="4.2" strokeLinecap="square" />
            {/* R */}
            <path d="M139 36 L139 6 L156 6 L161 11 L161 18 L156 22 L139 22 M152 22 L162 36" fill="none" stroke="url(#wfTitleMetal)" strokeWidth="4.2" strokeLinecap="square" strokeLinejoin="bevel" />
            {/* Glowing Silicon Die Separator */}
            <polygon points="181,13 189,21 181,29 173,21" fill="url(#wfTitleAccent)" />
            {/* S */}
            <path d="M220 9 L216 6 L203 6 L199 10 L199 17 L203 20 L216 22 L220 26 L220 32 L216 36 L202 36 L198 32" fill="none" stroke="url(#wfTitleAccent)" strokeWidth="4.2" strokeLinecap="square" strokeLinejoin="bevel" />
            {/* T */}
            <path d="M229 6 L253 6 M241 6 L241 36" fill="none" stroke="url(#wfTitleAccent)" strokeWidth="4.2" strokeLinecap="square" />
            {/* A */}
            <path d="M259 36 L270 6 L281 36 M263 26 L277 26" fill="none" stroke="url(#wfTitleAccent)" strokeWidth="4.2" strokeLinecap="square" strokeLinejoin="bevel" />
            {/* T */}
            <path d="M288 6 L312 6 M300 6 L300 36" fill="none" stroke="url(#wfTitleAccent)" strokeWidth="4.2" strokeLinecap="square" />
            {/* E */}
            <path d="M342 6 L322 6 L322 36 L342 36 M322 21 L337 21" fill="none" stroke="url(#wfTitleAccent)" strokeWidth="4.2" strokeLinecap="square" />
            {/* Micro-trace underline */}
            <path d="M4 40 L162 40 M198 40 L342 40" stroke="#38bdf8" strokeWidth="1.2" opacity="0.55" />
          </svg>
          <span className="rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold tracking-widest text-cyan-200">
            FRONTIER 3D EDITION
          </span>
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
