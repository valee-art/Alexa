import React, { useState } from 'react';
import { formatCompactIDR, formatIDR } from '../../utils/formatters';

export interface SeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
}

export const DualLineAreaChart: React.FC<{
  data: SeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  onSelectPoint?: (point: SeriesPoint, index: number) => void;
}> = ({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#6EC6FF',
  secondaryColor = '#8B8CF6',
  height = 240,
  onSelectPoint,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-44 text-sm text-[#4D7399] dark:text-[#B6C5E8]">
        Belum ada data grafik untuk periode ini.
      </div>
    );
  }

  const width = 680;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = data.flatMap((d) =>
    d.secondary !== undefined ? [d.primary, d.secondary] : [d.primary]
  );
  const maxVal = Math.max(1000, ...allValues);
  const minVal = Math.min(0, ...allValues);
  const span = Math.max(1, maxVal - minVal);

  const getX = (idx: number) =>
    data.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (data.length - 1)) * plotW;
  const getY = (val: number) => padTop + ((maxVal - val) / span) * plotH;

  const buildPath = (accessor: (d: SeriesPoint) => number) =>
    data
      .map((d, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(accessor(d)).toFixed(1)}`)
      .join(' ');

  const primaryPath = buildPath((d) => d.primary);
  const baselineY = getY(Math.max(0, minVal));
  const areaPath = `${primaryPath} L ${getX(data.length - 1).toFixed(1)} ${baselineY.toFixed(1)} L ${getX(0).toFixed(1)} ${baselineY.toFixed(1)} Z`;

  const hasSecondary = data.some((d) => d.secondary !== undefined);
  const secondaryPath = hasSecondary ? buildPath((d) => d.secondary || 0) : '';

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * span);
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-[#1A446B] dark:text-[#F1F5FF] font-medium">
            <span className="w-3 h-1.5 rounded-full" style={{ backgroundColor: primaryColor }} />
            <span>{primaryLabel}</span>
          </div>
          {secondaryLabel && hasSecondary && (
            <div className="flex items-center gap-1.5 text-[#1A446B] dark:text-[#F1F5FF] font-medium">
              <span className="w-3 h-1.5 rounded-full" style={{ backgroundColor: secondaryColor }} />
              <span>{secondaryLabel}</span>
            </div>
          )}
        </div>
        {activePoint && (
          <div className="font-mono-num text-xs px-2.5 py-1 rounded-lg bg-[#EAF6FF] dark:bg-[#222E49] text-[#123456] dark:text-[#F8FAFF] border border-[#C9D6EF] dark:border-[#34415E]">
            <span className="font-semibold mr-2">{activePoint.label}:</span>
            <span>{primaryLabel} {formatIDR(activePoint.primary)}</span>
            {secondaryLabel && activePoint.secondary !== undefined && (
              <span className="ml-2">· {secondaryLabel} {formatIDR(activePoint.secondary)}</span>
            )}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label={primaryLabel}
      >
        <defs>
          <linearGradient id={`grad-${primaryLabel.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={primaryColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {ticks.map((val, idx) => {
          const y = getY(val);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-[#C9D6EF]/60 dark:stroke-[#34415E]"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#4D7399] dark:fill-[#B6C5E8] text-[10px] font-mono-num"
              >
                {formatCompactIDR(val)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#grad-${primaryLabel.replace(/\s+/g, '')})`} />
        <path
          d={primaryPath}
          fill="none"
          stroke={primaryColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {hasSecondary && (
          <path
            d={secondaryPath}
            fill="none"
            stroke={secondaryColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((d, idx) => {
          const x = getX(idx);
          const y1 = getY(d.primary);
          const showLabel = data.length <= 10 || idx % Math.ceil(data.length / 7) === 0 || idx === data.length - 1;
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${d.label}-${idx}`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectPoint?.(d, idx)}
            >
              <rect
                x={x - Math.max(12, plotW / Math.max(2, data.length) / 2)}
                y={padTop}
                width={Math.max(24, plotW / Math.max(1, data.length))}
                height={plotH}
                fill="transparent"
              />
              {isHovered && (
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + plotH}
                  className="stroke-[#3A6FD8]/40 dark:stroke-[#6EC6FF]/40"
                  strokeWidth="1"
                />
              )}
              <circle
                cx={x}
                cy={y1}
                r={isHovered ? 5 : 3}
                fill={primaryColor}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              {d.secondary !== undefined && (
                <circle
                  cx={x}
                  cy={getY(d.secondary)}
                  r={isHovered ? 5 : 3}
                  fill={secondaryColor}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              )}
              {showLabel && (
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-[#4D7399] dark:fill-[#B6C5E8] text-[10px]"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const BarTrendChart: React.FC<{
  data: SeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  onSelectBar?: (point: SeriesPoint, index: number) => void;
}> = ({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#3A6FD8',
  secondaryColor = '#8B8CF6',
  height = 230,
  onSelectBar,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-44 text-sm text-[#4D7399] dark:text-[#B6C5E8]">
        Belum ada data untuk ditampilkan.
      </div>
    );
  }

  const width = 680;
  const padLeft = 64;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    1000,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0])
  );
  const hasSecondary = data.some((d) => d.secondary !== undefined);
  const groupW = plotW / data.length;
  const barW = Math.min(26, Math.max(6, hasSecondary ? groupW * 0.32 : groupW * 0.56));
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 font-medium text-[#1A446B] dark:text-[#F1F5FF]">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: primaryColor }} />
            <span>{primaryLabel}</span>
          </div>
          {secondaryLabel && hasSecondary && (
            <div className="flex items-center gap-1.5 font-medium text-[#1A446B] dark:text-[#F1F5FF]">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: secondaryColor }} />
              <span>{secondaryLabel}</span>
            </div>
          )}
        </div>
        {activePoint && (
          <div className="font-mono-num text-xs px-2.5 py-1 rounded-lg bg-[#EAF6FF] dark:bg-[#222E49] text-[#123456] dark:text-[#F8FAFF] border border-[#C9D6EF] dark:border-[#34415E]">
            <span className="font-semibold mr-2">{activePoint.label}:</span>
            <span>{formatIDR(activePoint.primary)}</span>
            {secondaryLabel && activePoint.secondary !== undefined && (
              <span className="ml-2">· {secondaryLabel}: {formatIDR(activePoint.secondary)}</span>
            )}
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const val = t * maxVal;
          const y = padTop + plotH - t * plotH;
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-[#C9D6EF]/60 dark:stroke-[#34415E]"
                strokeDasharray="3 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#4D7399] dark:fill-[#B6C5E8] text-[10px] font-mono-num"
              >
                {formatCompactIDR(val)}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const cx = padLeft + idx * groupW + groupW / 2;
          const h1 = (Math.max(0, d.primary) / maxVal) * plotH;
          const h2 = d.secondary !== undefined ? (Math.max(0, d.secondary) / maxVal) * plotH : 0;
          const showLabel = data.length <= 12 || idx % Math.ceil(data.length / 8) === 0 || idx === data.length - 1;

          return (
            <g
              key={`${d.label}-${idx}`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectBar?.(d, idx)}
            >
              {hasSecondary ? (
                <>
                  <rect
                    x={cx - barW - 2}
                    y={padTop + plotH - h1}
                    width={barW}
                    height={Math.max(2, h1)}
                    rx="4"
                    fill={primaryColor}
                    opacity={hoveredIdx === idx ? 1 : 0.85}
                  />
                  <rect
                    x={cx + 2}
                    y={padTop + plotH - h2}
                    width={barW}
                    height={Math.max(2, h2)}
                    rx="4"
                    fill={secondaryColor}
                    opacity={hoveredIdx === idx ? 1 : 0.85}
                  />
                </>
              ) : (
                <rect
                  x={cx - barW / 2}
                  y={padTop + plotH - h1}
                  width={barW}
                  height={Math.max(2, h1)}
                  rx="4"
                  fill={primaryColor}
                  opacity={hoveredIdx === idx ? 1 : 0.85}
                />
              )}
              {showLabel && (
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-[#4D7399] dark:fill-[#B6C5E8] text-[10px]"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export interface DonutSlice {
  label: string;
  value: number;
  color?: string;
}

const AURORA_PALETTE = [
  '#3A6FD8',
  '#6EC6FF',
  '#8B8CF6',
  '#4EA8DE',
  '#A59BFF',
  '#56CFE1',
  '#748CAB',
  '#64DFDF',
];

export const DonutBreakdownChart: React.FC<{
  slices: DonutSlice[];
  centerLabel: string;
  onSelectSlice?: (slice: DonutSlice) => void;
}> = ({ slices, centerLabel, onSelectSlice }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const validSlices = slices.filter((s) => s.value > 0);
  const total = validSlices.reduce((s, item) => s + item.value, 0);

  if (total <= 0) {
    return (
      <div className="flex items-center justify-center h-44 text-sm text-[#4D7399] dark:text-[#B6C5E8]">
        Belum ada distribusi kategori untuk ditampilkan.
      </div>
    );
  }

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
      <div className="sm:col-span-5 flex items-center justify-center relative">
        <svg viewBox="0 0 180 180" className="w-44 h-44 -rotate-90">
          {validSlices.map((slice, idx) => {
            const pct = slice.value / total;
            const dash = pct * circumference;
            const gap = circumference - dash;
            const dashOffset = -offsetAccumulator;
            offsetAccumulator += dash;
            const color = slice.color || AURORA_PALETTE[idx % AURORA_PALETTE.length];
            const isActive = activeIdx === idx;
            return (
              <circle
                key={slice.label}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth={isActive ? 24 : 20}
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                onClick={() => onSelectSlice?.(slice)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8]">
            {activeIdx !== null ? validSlices[activeIdx].label : centerLabel}
          </span>
          <span className="text-sm font-bold font-mono-num text-[#123456] dark:text-[#F8FAFF] mt-0.5">
            {activeIdx !== null ? formatCompactIDR(validSlices[activeIdx].value) : formatCompactIDR(total)}
          </span>
        </div>
      </div>

      <div className="sm:col-span-7 space-y-2 max-h-52 overflow-y-auto pr-1">
        {validSlices.map((slice, idx) => {
          const pct = Math.round((slice.value / total) * 100);
          const color = slice.color || AURORA_PALETTE[idx % AURORA_PALETTE.length];
          return (
            <button
              key={slice.label}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => onSelectSlice?.(slice)}
              className="w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span className="text-xs font-medium text-[#1A446B] dark:text-[#F1F5FF] truncate">
                  {slice.label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono-num text-xs">
                <span className="text-[#4D7399] dark:text-[#B6C5E8]">{pct}%</span>
                <span className="font-semibold text-[#123456] dark:text-[#F8FAFF]">{formatIDR(slice.value)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
