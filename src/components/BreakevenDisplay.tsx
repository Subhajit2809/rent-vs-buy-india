'use client';

import { TrendingUp, TrendingDown, Minus, Clock, BarChart2 } from 'lucide-react';
import type { SimulationResult } from '@/lib/types';

interface BreakevenDisplayProps {
  result: SimulationResult;
  horizonYears: number;
}

function formatINR(value: number): string {
  if (Math.abs(value) >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
  if (Math.abs(value) >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function BreakevenDisplay({ result, horizonYears }: BreakevenDisplayProps) {
  const { breakevenYear, finalNetWorthBuy, finalNetWorthRent, recommendation, confidenceScore } = result;

  const RecommendationIcon =
    recommendation === 'buy' ? TrendingUp : recommendation === 'rent' ? TrendingDown : Minus;

  const recColors = {
    buy: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    rent: 'bg-rose-50 border-rose-200 text-rose-800',
    neutral: 'bg-amber-50 border-amber-200 text-amber-800',
  };

  const iconColors = {
    buy: 'text-emerald-600',
    rent: 'text-rose-600',
    neutral: 'text-amber-600',
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* Recommendation card */}
      <div className={`col-span-1 sm:col-span-1 rounded-xl border p-4 flex flex-col gap-2 ${recColors[recommendation]}`}>
        <div className="flex items-center gap-2">
          <RecommendationIcon size={20} className={iconColors[recommendation]} />
          <span className="text-xs font-semibold uppercase tracking-wide">Recommendation</span>
        </div>
        <p className="text-2xl font-bold capitalize">{recommendation}</p>
        <p className="text-xs opacity-75">
          Buying wins in {confidenceScore}% of simulated scenarios over {horizonYears} years.
        </p>
      </div>

      {/* Breakeven */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2 text-gray-500">
          <Clock size={16} />
          <span className="text-xs font-semibold uppercase tracking-wide">Breakeven</span>
        </div>
        <p className="text-2xl font-bold text-gray-800">
          {breakevenYear ? `Year ${breakevenYear}` : 'Beyond horizon'}
        </p>
        <p className="text-xs text-gray-500">
          {breakevenYear
            ? `Buying surpasses renting net worth at year ${breakevenYear}.`
            : `Buying does not break even within ${horizonYears} years.`}
        </p>
      </div>

      {/* Net worth comparison */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2 text-gray-500">
          <BarChart2 size={16} />
          <span className="text-xs font-semibold uppercase tracking-wide">Net Worth at Year {horizonYears}</span>
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center">
            <span className="text-xs text-indigo-600 font-medium">Buy</span>
            <span className="text-sm font-bold text-indigo-700">{formatINR(finalNetWorthBuy)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-violet-600 font-medium">Rent</span>
            <span className="text-sm font-bold text-violet-700">{formatINR(finalNetWorthRent)}</span>
          </div>
          <div className="mt-1 text-xs text-gray-500">
            Δ {formatINR(Math.abs(finalNetWorthBuy - finalNetWorthRent))} in favour of{' '}
            <strong>{finalNetWorthBuy >= finalNetWorthRent ? 'buying' : 'renting'}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
