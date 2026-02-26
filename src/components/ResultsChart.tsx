'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import type { SimulationResult } from '@/lib/types';

// ─────────────────────────────────────────────────────────────────────────────
// Formatters
// ─────────────────────────────────────────────────────────────────────────────

function formatINRAxis(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}${(abs / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${sign}${(abs / 1e5).toFixed(0)}L`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(0)}K`;
  return `${sign}${abs.toFixed(0)}`;
}

function formatINRTooltip(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Chart 1 — Net Worth Comparison (Area + Line)
// ─────────────────────────────────────────────────────────────────────────────

interface NetWorthTooltipProps {
  active?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload?: any[];
  label?: number;
}

function NetWorthTooltip({ active, payload, label }: NetWorthTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  // Extract values from the data point
  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-xl p-3.5 text-xs min-w-[180px]">
      <p className="font-semibold text-gray-700 mb-2.5 text-sm">Year {label}</p>
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block" />
              <span className="text-gray-600">Buy</span>
            </span>
            <span className="font-semibold text-gray-800">{formatINRTooltip(d.buyMid)}</span>
          </div>
          <span className="text-[10px] text-gray-400 pl-4">
            P25–P75: {formatINRTooltip(d.buyP25)} – {formatINRTooltip(d.buyP75)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-500 inline-block" />
              <span className="text-gray-600">Rent</span>
            </span>
            <span className="font-semibold text-gray-800">{formatINRTooltip(d.rentMid)}</span>
          </div>
          <span className="text-[10px] text-gray-400 pl-4">
            P25–P75: {formatINRTooltip(d.rentP25)} – {formatINRTooltip(d.rentP75)}
          </span>
        </div>
        <div className="border-t border-gray-100 pt-1.5 flex items-center justify-between">
          <span className="text-gray-500">Advantage</span>
          <span
            className={`font-bold ${d.buyMid >= d.rentMid ? 'text-emerald-600' : 'text-rose-600'}`}
          >
            {d.buyMid >= d.rentMid ? 'Buy' : 'Rent'} +{formatINRTooltip(Math.abs(d.buyMid - d.rentMid))}
          </span>
        </div>
      </div>
    </div>
  );
}

function NetWorthChart({ result }: { result: SimulationResult }) {
  const { yearlyPercentiles, breakevenYear } = result;

  const data = yearlyPercentiles.map((yp) => ({
    year: yp.year,
    // Buy band (25th–75th) encoded as a range array for recharts Area
    buyBand: [yp.buyP25, yp.buyP75] as [number, number],
    buyP25: yp.buyP25,
    buyP75: yp.buyP75,
    buyMid: yp.buyP50,
    // Rent band
    rentBand: [yp.rentP25, yp.rentP75] as [number, number],
    rentP25: yp.rentP25,
    rentP75: yp.rentP75,
    rentMid: yp.rentP50,
  }));

  return (
    <div className="flex flex-col gap-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-gray-500 px-1">
        <span className="flex items-center gap-1.5">
          <span className="w-5 h-0.5 bg-indigo-500 rounded-full inline-block" />
          Buy (median)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-5 h-0.5 bg-violet-500 rounded-full inline-block" />
          Rent (median)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-2.5 bg-indigo-500/15 rounded-sm border border-indigo-200/50 inline-block" />
          Buy P25–P75
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-2.5 bg-violet-500/15 rounded-sm border border-violet-200/50 inline-block" />
          Rent P25–P75
        </span>
        {breakevenYear && (
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-0 border-t-2 border-dashed border-emerald-400 inline-block" />
            Breakeven
          </span>
        )}
      </div>

      <ResponsiveContainer width="100%" height={360}>
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="buyBandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="rentBandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.04} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickFormatter={(v) => `Y${v}`}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickFormatter={formatINRAxis}
            width={52}
            axisLine={false}
            tickLine={false}
          />
          <RechartsTooltip
            content={<NetWorthTooltip />}
            cursor={{ stroke: '#d1d5db', strokeWidth: 1, strokeDasharray: '4 4' }}
          />

          {/* Breakeven vertical line */}
          {breakevenYear && (
            <ReferenceLine
              x={breakevenYear}
              stroke="#34d399"
              strokeWidth={2}
              strokeDasharray="6 4"
              label={{
                value: `Breakeven Y${breakevenYear}`,
                position: 'top',
                fill: '#059669',
                fontSize: 10,
                fontWeight: 600,
              }}
            />
          )}

          {/* Buy band (25th–75th) */}
          <Area
            type="monotone"
            dataKey="buyP75"
            stroke="none"
            fill="url(#buyBandGrad)"
            fillOpacity={1}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="buyP25"
            stroke="none"
            fill="#ffffff"
            fillOpacity={1}
            isAnimationActive={false}
          />

          {/* Rent band (25th–75th) */}
          <Area
            type="monotone"
            dataKey="rentP75"
            stroke="none"
            fill="url(#rentBandGrad)"
            fillOpacity={1}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="rentP25"
            stroke="none"
            fill="#ffffff"
            fillOpacity={1}
            isAnimationActive={false}
          />

          {/* Median lines on top */}
          <Line
            type="monotone"
            dataKey="buyMid"
            stroke="#6366f1"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="rentMid"
            stroke="#8b5cf6"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, fill: '#8b5cf6', stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <p className="text-[11px] text-gray-400 text-center leading-relaxed">
        Net worth over time — shaded bands show 25th–75th percentile range from{' '}
        {result.rawSimulations.length.toLocaleString()} simulations
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chart 2 — Outcome Distribution Histogram at final year
// ─────────────────────────────────────────────────────────────────────────────

const NUM_BINS = 20;

interface BinData {
  label: string;
  rangeStart: number;
  rangeEnd: number;
  count: number;
  percent: number;
  isBuyWins: boolean;
}

function buildHistogramData(result: SimulationResult): BinData[] {
  const horizon = result.yearlyPercentiles.length;
  const raw = result.rawSimulations;

  // Compute (buy−rent) at final year for each run
  const diffs = raw.map((run) => {
    const snap = run[horizon - 1];
    return snap.netWorthBuy - snap.netWorthRent;
  });

  const minVal = Math.min(...diffs);
  const maxVal = Math.max(...diffs);
  const range = maxVal - minVal || 1;
  const binWidth = range / NUM_BINS;

  const bins: BinData[] = [];
  for (let i = 0; i < NUM_BINS; i++) {
    const rangeStart = minVal + i * binWidth;
    const rangeEnd = rangeStart + binWidth;
    const midpoint = (rangeStart + rangeEnd) / 2;
    bins.push({
      label: formatINRAxis(midpoint),
      rangeStart,
      rangeEnd,
      count: 0,
      percent: 0,
      isBuyWins: midpoint >= 0,
    });
  }

  for (const d of diffs) {
    let idx = Math.floor((d - minVal) / binWidth);
    if (idx >= NUM_BINS) idx = NUM_BINS - 1;
    if (idx < 0) idx = 0;
    bins[idx].count++;
  }

  const total = diffs.length;
  for (const bin of bins) {
    bin.percent = (bin.count / total) * 100;
  }

  return bins;
}

interface HistTooltipProps {
  active?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload?: any[];
}

function HistTooltip({ active, payload }: HistTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d: BinData = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-xl p-3 text-xs min-w-[200px]">
      <p className="font-semibold text-gray-700 mb-1.5">
        {d.isBuyWins ? 'Buying is ahead' : 'Renting is ahead'}
      </p>
      <div className="flex flex-col gap-1 text-gray-500">
        <span>
          Range: {formatINRTooltip(d.rangeStart)} to {formatINRTooltip(d.rangeEnd)}
        </span>
        <span>
          Scenarios: <strong className="text-gray-700">{d.count}</strong> ({d.percent.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
}

function OutcomeHistogram({ result }: { result: SimulationResult }) {
  const bins = useMemo(() => buildHistogramData(result), [result]);
  const horizon = result.yearlyPercentiles.length;

  const buyPct = result.confidenceScore;
  const rentPct = 100 - buyPct;

  return (
    <div className="flex flex-col gap-3">
      {/* Summary badges */}
      <div className="flex flex-wrap items-center gap-3 px-1">
        <span className="flex items-center gap-1.5 text-xs">
          <span className="w-3 h-3 rounded bg-emerald-500/80 inline-block" />
          <span className="text-gray-600">
            Buy wins: <strong className="text-emerald-700">{buyPct}%</strong>
          </span>
        </span>
        <span className="flex items-center gap-1.5 text-xs">
          <span className="w-3 h-3 rounded bg-rose-400/80 inline-block" />
          <span className="text-gray-600">
            Rent wins: <strong className="text-rose-700">{rentPct}%</strong>
          </span>
        </span>
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={bins} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            interval="preserveStartEnd"
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={false}
            angle={-30}
            dy={8}
            height={45}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickFormatter={(v) => `${v}%`}
            width={38}
            axisLine={false}
            tickLine={false}
          />
          <RechartsTooltip
            content={<HistTooltip />}
            cursor={{ fill: '#f9fafb', radius: 4 }}
          />
          <ReferenceLine x={0} stroke="#9ca3af" strokeDasharray="4 4" strokeWidth={1} />
          <Bar dataKey="percent" radius={[3, 3, 0, 0]} maxBarSize={40} isAnimationActive={false}>
            {bins.map((bin, i) => (
              <Cell
                key={i}
                fill={bin.isBuyWins ? '#34d399' : '#fb7185'}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <p className="text-[11px] text-gray-400 text-center leading-relaxed">
        Distribution of (Buy − Rent) net worth difference at Year {horizon} — green = buying ahead, red = renting ahead
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Public component — both charts
// ─────────────────────────────────────────────────────────────────────────────

interface ResultsChartProps {
  result: SimulationResult;
}

export default function ResultsChart({ result }: ResultsChartProps) {
  const horizon = result.yearlyPercentiles.length;

  return (
    <div className="flex flex-col gap-8">
      {/* Chart 1 */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-1">Net Worth Comparison</h3>
        <p className="text-xs text-gray-400 mb-4">
          Median buy vs rent net worth with 25th–75th percentile confidence bands
        </p>
        <NetWorthChart result={result} />
      </div>

      {/* Chart 2 */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-1">
          Outcome Distribution at Year {horizon}
        </h3>
        <p className="text-xs text-gray-400 mb-4">
          How many scenarios favour buying vs renting at the end of the horizon
        </p>
        <OutcomeHistogram result={result} />
      </div>
    </div>
  );
}
