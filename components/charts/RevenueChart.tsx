'use client';

import { useId, useState } from 'react';

export type RevenuePoint = {
  readonly label: string;
  readonly value: number;
  readonly count?: number;
};

type RevenueChartProps = {
  readonly data: ReadonlyArray<RevenuePoint>;
  readonly height?: number;
  readonly unit?: string;
  readonly emptyLabel?: string;
};

/**
 * Clean interactive SVG area + line chart for SaaS revenue and order analytics.
 */
export function RevenueChart({
  data,
  height = 200,
  unit = 'USDT',
  emptyLabel = 'No revenue recorded in this window',
}: RevenueChartProps): JSX.Element {
  const gradientId = useId();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-[var(--r-md)] border border-dashed border-[var(--border)] bg-[var(--bg-raised)]/40 text-xs text-[var(--text-2)]"
        style={{ height }}
      >
        {emptyLabel}
      </div>
    );
  }

  const width = 640;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const values = data.map((d) => d.value);
  const rawMax = Math.max(...values, 0);
  const maxVal = rawMax > 0 ? rawMax * 1.15 : 10;

  const coords = data.map((point, index) => {
    const x = data.length === 1 ? padLeft + plotW / 2 : padLeft + (index / (data.length - 1)) * plotW;
    const y = padTop + plotH - (point.value / maxVal) * plotH;
    return { x, y, ...point };
  });

  const linePath = coords
    .map((pt, index) => `${index === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath =
    first && last
      ? `${linePath} L${last.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L${first.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const ticks = [0, 0.5, 1].map((ratio) => ({
    y: padTop + plotH - ratio * plotH,
    label: (ratio * maxVal).toFixed(rawMax >= 100 ? 0 : 1),
  }));

  const hovered = hoveredIndex !== null ? coords[hoveredIndex] ?? null : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Revenue trend chart"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="var(--border)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={tick.y + 3.5}
              textAnchor="end"
              fill="var(--text-3)"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}
        <path
          d={linePath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {hovered ? (
          <line
            x1={hovered.x}
            y1={padTop}
            x2={hovered.x}
            y2={padTop + plotH}
            stroke="var(--border-soft)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        ) : null}

        {coords.map((pt, index) => {
          const isHovered = hoveredIndex === index;
          return (
            <g key={`${pt.label}-${index}`}>
              <text
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                fill={isHovered ? 'var(--text-0)' : 'var(--text-3)'}
                fontSize="10"
                fontWeight={isHovered ? 600 : 400}
              >
                {pt.label}
              </text>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5 : 3}
                fill={isHovered ? 'var(--accent)' : 'var(--bg-card)'}
                stroke="var(--accent)"
                strokeWidth="2"
              />
              <rect
                x={pt.x - Math.max(plotW / Math.max(coords.length * 2, 2), 18)}
                y={padTop}
                width={Math.max(plotW / Math.max(coords.length, 1), 36)}
                height={plotH + padBottom}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(index)}
              />
            </g>
          );
        })}
      </svg>

      {hovered ? (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs shadow-[var(--shadow-md)]"
          style={{
            left: `${Math.min(Math.max((hovered.x / width) * 100, 12), 82)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <p className="font-medium text-[var(--text-0)]">{hovered.label}</p>
          <p className="font-mono text-[var(--accent)]">
            {hovered.value.toFixed(2)} {unit}
          </p>
          {typeof hovered.count === 'number' ? (
            <p className="text-[11px] text-[var(--text-2)]">
              {hovered.count} {hovered.count === 1 ? 'order' : 'orders'}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default RevenueChart;
