'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { SimulationResult } from '@/lib/types';

interface ResultsChartProps {
  result: SimulationResult;
}

function formatINRShort(value: number): string {
  if (Math.abs(value) >= 1e7) return `${(value / 1e7).toFixed(1)}Cr`;
  if (Math.abs(value) >= 1e5) return `${(value / 1e5).toFixed(1)}L`;
  return value.toFixed(0);
}

interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: number;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-gray-700 mb-2">Year {label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex justify-between gap-4">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <span className="font-medium text-gray-800">₹{formatINRShort(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function ResultsChart({ result }: ResultsChartProps) {
  const { percentileLow, percentileMid, percentileHigh } = result;

  // Merge into a flat dataset for recharts
  const data = percentileMid.map((mid, i) => ({
    year: mid.year,
    buyMid: mid.netWorthBuy,
    rentMid: mid.netWorthRent,
    buyLow: percentileLow[i].netWorthBuy,
    buyHigh: percentileHigh[i].netWorthBuy,
    rentLow: percentileLow[i].netWorthRent,
    rentHigh: percentileHigh[i].netWorthRent,
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-indigo-500" />
          <span>Buy (median)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-violet-500" />
          <span>Rent (median)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-6 h-3 rounded bg-indigo-100" />
          <span>Buy 10th–90th %ile</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-6 h-3 rounded bg-violet-100" />
          <span>Rent 10th–90th %ile</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={340}>
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="buyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="rentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickFormatter={(v) => `Y${v}`}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickFormatter={formatINRShort}
            width={56}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ display: 'none' }} />

          {/* Buy band */}
          <Area
            type="monotone"
            dataKey="buyHigh"
            stroke="none"
            fill="#e0e7ff"
            fillOpacity={1}
            legendType="none"
            name="Buy High"
          />
          <Area
            type="monotone"
            dataKey="buyLow"
            stroke="none"
            fill="#ffffff"
            fillOpacity={1}
            legendType="none"
            name="Buy Low"
          />

          {/* Rent band */}
          <Area
            type="monotone"
            dataKey="rentHigh"
            stroke="none"
            fill="#ede9fe"
            fillOpacity={1}
            legendType="none"
            name="Rent High"
          />
          <Area
            type="monotone"
            dataKey="rentLow"
            stroke="none"
            fill="#ffffff"
            fillOpacity={1}
            legendType="none"
            name="Rent Low"
          />

          {/* Median lines */}
          <Area
            type="monotone"
            dataKey="buyMid"
            stroke="#6366f1"
            strokeWidth={2.5}
            fill="url(#buyGrad)"
            dot={false}
            name="Buy (median)"
          />
          <Area
            type="monotone"
            dataKey="rentMid"
            stroke="#7c3aed"
            strokeWidth={2.5}
            fill="url(#rentGrad)"
            dot={false}
            name="Rent (median)"
          />
        </AreaChart>
      </ResponsiveContainer>
      <p className="text-xs text-gray-400 text-center">
        Net worth over time — shaded bands show 10th–90th percentile range from {1000} Monte Carlo simulations
      </p>
    </div>
  );
}
