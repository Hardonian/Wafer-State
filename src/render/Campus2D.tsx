import React, { useEffect, useRef } from 'react';
import { BUILDINGS } from '../sim/buildings';
import type { BuildingType, GameState } from '../sim/types';
import { GRID_COLS, GRID_ROWS } from '../sim/types';

interface Campus2DProps {
  state: GameState;
  selectedTool: BuildingType;
  selectedTile: { x: number; y: number } | null;
  recommendedBuild?: { type: BuildingType; x: number; y: number };
  reducedMotion: boolean;
  accentColorHex?: string;
  onTileClick: (x: number, y: number) => void;
}

/**
 * High-DPI 2D Tactical Cleanroom Canvas view (also serves as automatic fallback
 * when WebGL is unavailable or player prefers ultra-crisp flat tactical blueprint mode).
 */
export const Campus2D: React.FC<Campus2DProps> = ({
  state,
  selectedTool,
  selectedTile,
  recommendedBuild,
  reducedMotion,
  accentColorHex = '#38bdf8',
  onTileClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverRef = useRef<{ x: number; y: number } | null>(null);
  const layoutRef = useRef({ ox: 0, oy: 0, tw: 64, th: 64 });

  const stateRef = useRef(state);
  stateRef.current = state;
  const toolRef = useRef(selectedTool);
  toolRef.current = selectedTool;
  const selRef = useRef(selectedTile);
  selRef.current = selectedTile;
  const recRef = useRef(recommendedBuild);
  recRef.current = recommendedBuild;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const accentRef = useRef(accentColorHex);
  accentRef.current = accentColorHex;
  const cueAnimRef = useRef<{
    seq: number;
    kind: 'clean_batch' | 'contract_complete' | 'node_breakthrough';
    age: number;
  } | null>(null);

  useEffect(() => {
    const cue = state.lastRewardCue;
    if (!cue) return;
    if (!cueAnimRef.current || cueAnimRef.current.seq !== cue.seq) {
      cueAnimRef.current = { seq: cue.seq, kind: cue.kind, age: 0 };
    }
  }, [state.lastRewardCue]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    let prev = performance.now();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      t += dt * (reducedRef.current ? 0.15 : 1);

      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, parent.clientWidth);
      const h = Math.max(200, parent.clientHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const padX = w < 600 ? 14 : 34;
      const padY = w < 600 ? 16 : 32;
      const tileSize = Math.floor(Math.min((w - padX * 2) / GRID_COLS, (h - padY * 2) / GRID_ROWS));
      const gw = tileSize * GRID_COLS;
      const gh = tileSize * GRID_ROWS;
      const ox = Math.floor((w - gw) / 2);
      const oy = Math.floor((h - gh) / 2);
      layoutRef.current = { ox, oy, tw: tileSize, th: tileSize };

      // Background radial gradient
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#0f1c30');
      bg.addColorStop(1, '#060a12');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Campus apron (tinted cleanly by active Cleanroom Accent Theme)
      ctx.fillStyle = 'rgba(13, 24, 42, 0.9)';
      ctx.strokeStyle = accentRef.current || 'rgba(56, 189, 248, 0.45)';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(ox - 8, oy - 8, gw + 16, gh + 16, 12);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;

      const st = stateRef.current;

      // Grid tiles
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const px = ox + x * tileSize;
          const py = oy + y * tileSize;
          const isSel = selRef.current?.x === x && selRef.current?.y === y;
          const isHover = hoverRef.current?.x === x && hoverRef.current?.y === y;

          ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(20, 34, 56, 0.72)' : 'rgba(15, 27, 46, 0.72)';
          ctx.beginPath();
          ctx.roundRect(px + 2, py + 2, tileSize - 4, tileSize - 4, 7);
          ctx.fill();

          ctx.strokeStyle = isSel
            ? '#22d3ee'
            : isHover
              ? 'rgba(56, 189, 248, 0.55)'
              : 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = isSel ? 2 : 1;
          ctx.stroke();

          // Recommended Turn-1 pulsing beacon
          const rec = recRef.current;
          if (rec && rec.x === x && rec.y === y && !st.grid[y]?.[x]?.building) {
            const pulse = 0.45 + 0.5 * Math.sin(t * 4.5);
            ctx.strokeStyle = `rgba(52, 211, 153, ${pulse})`;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(px + 5, py + 5, tileSize - 10, tileSize - 10);
          }
        }
      }

      // Colorblind-safe conduits with directional flow chevrons (shapez-inspired clarity)
      const bList: { x: number; y: number; type: BuildingType }[] = [];
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const b = st.grid[y]?.[x]?.building;
          if (b) bList.push({ x, y, type: b.type });
        }
      }

      const drawPipe = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        color: string,
        dash: number[],
        speed: number,
      ) => {
        const ax = ox + a.x * tileSize + tileSize / 2;
        const ay = oy + a.y * tileSize + tileSize / 2;
        const bx = ox + b.x * tileSize + tileSize / 2;
        const by = oy + b.y * tileSize + tileSize / 2;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.lineDashOffset = -t * speed;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        // Directional flow chevron at elbow midpoint
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(bx, ay, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Hover Adjacency Synergy Preview Arcs in 2D Tactical mode
      const hov = hoverRef.current;
      if (hov && !st.grid[hov.y]?.[hov.x]?.building) {
        const synergies = new Set(BUILDINGS[toolRef.current].adjacencySynergies);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = hov.x + (dx ?? 0);
          const ny = hov.y + (dy ?? 0);
          const nb = st.grid[ny]?.[nx]?.building;
          if (nb && synergies.has(nb.type)) {
            drawPipe(hov, { x: nx, y: ny }, 'rgba(52, 211, 153, 0.85)', [4, 4], 20);
          }
        }
      }

      for (const src of bList) {
        if (src.type === 'power_substation') {
          for (const dst of bList) {
            if (dst.type !== 'power_substation' && Math.abs(src.x - dst.x) + Math.abs(src.y - dst.y) <= 3) {
              drawPipe(src, dst, 'rgba(251, 191, 36, 0.35)', [8, 6], 24);
            }
          }
        } else if (src.type === 'upw_plant') {
          for (const dst of bList) {
            if (dst.type === 'litho_bay' || dst.type === 'cooling_tower' || dst.type === 'packaging_fab') {
              drawPipe(src, dst, 'rgba(34, 211, 238, 0.38)', [3, 6], 18);
            }
          }
        } else if (src.type === 'litho_bay') {
          for (const dst of bList) {
            if (dst.type === 'packaging_fab' || dst.type === 'metrology_lab') {
              drawPipe(src, dst, 'rgba(167, 139, 250, 0.42)', [], 0);
            }
          }
        }
      }

      // Buildings
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const b = st.grid[y]?.[x]?.building;
          if (!b) continue;
          const def = BUILDINGS[b.type];
          const px = ox + x * tileSize;
          const py = oy + y * tileSize;

          ctx.fillStyle = '#0f1b2e';
          ctx.strokeStyle =
            b.health === 'critical' ? '#fb7185' : b.health === 'strained' ? '#fbbf24' : def.color;
          ctx.lineWidth = b.health === 'optimal' ? 1.8 : 2.5;
          ctx.beginPath();
          ctx.roundRect(px + 6, py + 6, tileSize - 12, tileSize - 12, 8);
          ctx.fill();
          ctx.stroke();

          // Inner color accent core
          ctx.fillStyle = def.color;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.arc(px + tileSize / 2, py + tileSize * 0.44, tileSize * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          // Tier badge
          ctx.fillStyle = def.accentColor;
          ctx.font = `700 ${Math.max(9, Math.floor(tileSize * 0.14))}px ui-monospace, monospace`;
          ctx.textAlign = 'left';
          ctx.fillText(`T${b.level}`, px + 10, py + 18);

          // Health status dot
          ctx.fillStyle =
            b.health === 'critical' ? '#fb7185' : b.health === 'strained' ? '#fbbf24' : '#34d399';
          ctx.beginPath();
          ctx.arc(px + tileSize - 13, py + 14, 3.5, 0, Math.PI * 2);
          ctx.fill();

          // Plain-English nickname
          if (tileSize >= 50) {
            ctx.fillStyle = '#e2e8f0';
            ctx.font = `600 ${Math.max(8, Math.floor(tileSize * 0.125))}px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(def.nickname, px + tileSize / 2, py + tileSize - 10);
          }
        }
      }

      // Diegetic Milestone 9 Reward Cues (cleanroom light sweep, contract halo pulse, silicon-wafer shimmer)
      const cue = cueAnimRef.current;
      if (cue) {
        cue.age += dt;
        const duration = 0.95;
        const p = Math.min(1, cue.age / duration);
        const alpha = (1 - p) * 0.42;
        ctx.save();
        if (reducedRef.current) {
          ctx.strokeStyle =
            cue.kind === 'contract_complete'
              ? `rgba(251, 191, 36, ${alpha})`
              : cue.kind === 'node_breakthrough'
                ? `rgba(167, 139, 250, ${alpha})`
                : `rgba(52, 211, 153, ${alpha})`;
          ctx.lineWidth = 3;
          ctx.strokeRect(ox - 6, oy - 6, gw + 12, gh + 12);
        } else if (cue.kind === 'clean_batch') {
          // Subtle horizontal cleanroom laminar light sweep across campus apron
          const sweepX = ox + p * gw;
          const grad = ctx.createLinearGradient(sweepX - 54, 0, sweepX + 54, 0);
          grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
          grad.addColorStop(0.5, `rgba(52, 211, 153, ${alpha * 0.7})`);
          grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(ox, oy, gw, gh);
        } else if (cue.kind === 'contract_complete') {
          // Subtle golden-emerald halo pulse
          const cx = ox + gw / 2;
          const cy = oy + gh / 2;
          const rad = 24 + p * Math.max(gw, gh) * 0.52;
          ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
        } else if (cue.kind === 'node_breakthrough') {
          // Crisp confetti-free concentric silicon-wafer optical diffraction shimmer
          const cx = ox + gw / 2;
          const cy = oy + gh / 2;
          const rOuter = 30 + p * Math.max(gw, gh) * 0.56;
          ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.9})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(8, rOuter * 0.74), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        if (p >= 1) cueAnimRef.current = null;
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toTile = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const { ox, oy, tw, th } = layoutRef.current;
    const x = Math.floor((clientX - rect.left - ox) / tw);
    const y = Math.floor((clientY - rect.top - oy) / th);
    if (x >= 0 && x < GRID_COLS && y >= 0 && y < GRID_ROWS) return { x, y };
    return null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full cursor-pointer touch-manipulation"
      onPointerMove={(e) => {
        hoverRef.current = toTile(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        hoverRef.current = null;
      }}
      onPointerDown={(e) => {
        const hit = toTile(e.clientX, e.clientY);
        if (hit) onTileClick(hit.x, hit.y);
      }}
    />
  );
};
