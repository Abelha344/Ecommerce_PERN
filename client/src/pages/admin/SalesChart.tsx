import { formatMoney } from '../../utils/format';
import type { SalesPoint } from '../../services/adminApi';

type Props = {
  series: SalesPoint[];
};

export default function SalesChart({ series }: Props) {
  const width = 720;
  const height = 260;
  const pad = { top: 20, right: 16, bottom: 36, left: 52 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxRevenue = Math.max(...series.map((p) => p.revenueCents), 1);
  const points = series.map((p, i) => {
    const x = pad.left + (series.length <= 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
    const y = pad.top + innerH - (p.revenueCents / maxRevenue) * innerH;
    return { ...p, x, y };
  });

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const area =
    points.length > 0
      ? `${line} L ${points[points.length - 1]!.x} ${pad.top + innerH} L ${points[0]!.x} ${pad.top + innerH} Z`
      : '';

  const tickEvery = Math.max(1, Math.ceil(series.length / 7));

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[520px]">
        <defs>
          <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = pad.top + innerH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={pad.left + innerW}
                y1={y}
                y2={y}
                stroke="#e7e5e4"
                strokeWidth="1"
              />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-stone-400 text-[10px]">
                {formatMoney(Math.round(maxRevenue * t))}
              </text>
            </g>
          );
        })}

        {area && <path d={area} fill="url(#salesFill)" />}
        {line && <path d={line} fill="none" stroke="#d97706" strokeWidth="2.5" />}

        {points.map((p) => (
          <circle key={p.date} cx={p.x} cy={p.y} r="3" fill="#b45309" />
        ))}

        {points.map((p, i) =>
          i % tickEvery === 0 || i === points.length - 1 ? (
            <text
              key={`label-${p.date}`}
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-stone-500 text-[10px]"
            >
              {p.date.slice(5)}
            </text>
          ) : null
        )}
      </svg>
    </div>
  );
}
