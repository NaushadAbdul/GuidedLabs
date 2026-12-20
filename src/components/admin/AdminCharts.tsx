'use client';

import React, { useId, useState } from 'react';

export function AreaLineChart({
  data,
  seriesLabel,
  height = 220,
  color = '#3583C6',
}: {
  data: { label: string; value: number; secondary?: number }[];
  seriesLabel: string;
  height?: number;
  color?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const gradId = useId();

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-text-muted">
        No activity data recorded yet.
      </div>
    );
  }

  const width = 640;
  const padX = 32;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.value, d.secondary ?? 0)));

  const points = data.map((d, idx) => {
    const x = padX + (data.length === 1 ? innerW / 2 : (idx / (data.length - 1)) * innerW);
    const y = padY + innerH - (d.value / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padY + innerH} L ${points[0].x} ${padY + innerH} Z`;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={seriesLabel}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + innerH - t * innerH;
          const val = Math.round(t * maxVal);
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[var(--text-muted)] text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5.5 : 3.5}
              fill={hoveredIdx === idx ? '#296fab' : color}
              stroke="var(--bg-secondary)"
              strokeWidth="2"
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
            {(idx % Math.max(1, Math.floor(data.length / 7)) === 0 || idx === data.length - 1) && (
              <text
                x={p.x}
                y={height - 3}
                textAnchor="middle"
                className="fill-[var(--text-muted)] text-[10px]"
              >
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="pointer-events-none absolute right-3 top-2 rounded-xl border border-border-subtle bg-bg-secondary px-3 py-1.5 text-xs shadow-sm">
          <span className="font-semibold text-text-heading">{points[hoveredIdx].label}</span>
          <span className="ml-2 font-mono text-[#3583C6]">
            {points[hoveredIdx].value} {seriesLabel}
          </span>
        </div>
      )}
    </div>
  );
}

export function BarDistributionChart({
  items,
  valueSuffix = '',
}: {
  items: { label: string; value: number; sub?: string }[];
  valueSuffix?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  if (items.length === 0) {
    return <p className="py-6 text-center text-xs text-text-muted">No records available yet.</p>;
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-text-primary">{item.label}</span>
              <span className="shrink-0 font-mono font-semibold text-text-heading">
                {item.value}
                {valueSuffix}
                {item.sub ? <span className="ml-1.5 font-sans font-normal text-text-muted">({item.sub})</span> : null}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-bg-elevated">
              <div
                className="template-progress-fill h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CompletionRing({
  percent,
  label,
  size = 86,
}: {
  percent: number;
  label: string;
  size?: number;
}) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-elevated)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#3583C6"
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute font-display text-sm font-bold text-text-heading">
          {clamped}%
        </span>
      </div>
      <span className="text-[11px] font-medium text-text-muted">{label}</span>
    </div>
  );
}
