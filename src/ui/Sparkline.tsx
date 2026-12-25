import React from 'react';

interface SparklineProps {
  data: number[];
  color: string;
  min?: number;
  max?: number;
  height?: number;
  cursorIndex?: number | null;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  color,
  min,
  max,
  height = 42,
  cursorIndex = null,
}) => {
  const width = 200;
  if (data.length === 0) {
    return <div style={{ height }} className="w-full rounded bg-slate-950/60" />;
  }

  const lo = min !== undefined ? min : Math.min(...data) * 0.92;
  const hi = max !== undefined ? max : Math.max(lo + 10, Math.max(...data) * 1.08);
  const span = Math.max(1, hi - lo);

  const pts = data.map((v, i) => {
    const x = data.length === 1 ? width / 2 : 4 + (i / (data.length - 1)) * (width - 8);
    const y = height - 5 - ((v - lo) / span) * (height - 10);
    return { x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L${pts[pts.length - 1]!.x.toFixed(1)},${height} L${pts[0]!.x.toFixed(1)},${height} Z`
      : '';
  const activeIdx =
    cursorIndex !== null && cursorIndex >= 0 && cursorIndex < pts.length
      ? cursorIndex
      : pts.length - 1;
  const activePt = pts[activeIdx]!;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block w-full rounded bg-slate-950/65"
      style={{ height }}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {areaPath && <path d={areaPath} fill={color} fillOpacity={0.14} />}
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {cursorIndex !== null && cursorIndex >= 0 && cursorIndex < pts.length && (
        <line
          x1={activePt.x}
          y1={1}
          x2={activePt.x}
          y2={height - 1}
          stroke="#f8fafc"
          strokeOpacity={0.55}
          strokeWidth={1.2}
          strokeDasharray="2 2"
        />
      )}
      <circle cx={activePt.x} cy={activePt.y} r={3.6} fill={color} stroke="#0f172a" strokeWidth={1} />
    </svg>
  );
};
