'use client';

import {
  Home,
  TrendingUp,
  TrendingDown,
  Clock,
  Target,
  PiggyBank,
} from 'lucide-react';
import type { SimulationResult } from '@/lib/types';

interface BreakevenDisplayProps {
  result: SimulationResult;
  horizonYears: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatINR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)} L`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

type Sentiment = 'positive' | 'neutral' | 'negative';

function getSentiment(probability: number): Sentiment {
  if (probability >= 0.6) return 'positive';
  if (probability >= 0.4) return 'neutral';
  return 'negative';
}

const sentimentColors: Record<Sentiment, { bg: string; border: string; text: string; accent: string; bar: string }> = {
  positive: {
    bg: 'bg-emerald-50/80',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    accent: 'text-emerald-600',
    bar: 'bg-emerald-500',
  },
  neutral: {
    bg: 'bg-amber-50/80',
    border: 'border-amber-200',
    text: 'text-amber-800',
    accent: 'text-amber-600',
    bar: 'bg-amber-500',
  },
  negative: {
    bg: 'bg-rose-50/80',
    border: 'border-rose-200',
    text: 'text-rose-800',
    accent: 'text-rose-600',
    bar: 'bg-rose-500',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Interpretation paragraph
// ─────────────────────────────────────────────────────────────────────────────

function buildInterpretation(
  result: SimulationResult,
  horizonYears: number,
): string {
  const {
    breakevenYear,
    confidenceScore,
    buyProbabilityAtYear5,
    buyProbabilityAtYear10,
    finalNetWorthBuy,
    finalNetWorthRent,
    recommendation,
  } = result;

  const diff = finalNetWorthBuy - finalNetWorthRent;
  const absDiff = formatINR(Math.abs(diff));

  if (recommendation === 'buy') {
    const breakPart = breakevenYear
      ? `Buying breaks even around year ${breakevenYear}`
      : `While breakeven isn't reached within ${horizonYears} years on the median path`;
    const probPart =
      buyProbabilityAtYear10 > 0
        ? `, and by year 10, buying wins in ${Math.round(buyProbabilityAtYear10 * 100)}% of scenarios`
        : '';
    return `${breakPart}${probPart}. At the ${horizonYears}-year horizon, buying builds roughly ${absDiff} more net worth than renting (median). The numbers favour buying — but remember, real estate is illiquid and these projections assume you stay put for the full period.`;
  }

  if (recommendation === 'rent') {
    const earlyPart =
      buyProbabilityAtYear5 > 0
        ? `At 5 years, buying wins in only ${Math.round(buyProbabilityAtYear5 * 100)}% of scenarios. `
        : '';
    return `${earlyPart}Over ${horizonYears} years, renting and investing the savings builds roughly ${absDiff} more net worth than buying (median). ${
      breakevenYear
        ? `Buying doesn't catch up until around year ${breakevenYear}, which is a long time to be underwater.`
        : `Buying never catches up within the simulation horizon.`
    } Renting gives you flexibility and liquidity — a strong advantage here.`;
  }

  // neutral
  return `It's a close call. Buying wins in ${confidenceScore}% of simulations at the ${horizonYears}-year mark — essentially a coin flip. The median difference is just ${absDiff}. Your decision should come down to personal factors: job stability, how long you plan to stay, and whether you value the flexibility of renting over the forced savings of a home loan.`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Stat card
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  sentiment,
  progress,
}: {
  icon: typeof Target;
  label: string;
  value: string;
  sub?: string;
  sentiment: Sentiment;
  progress?: number; // 0-100
}) {
  const c = sentimentColors[sentiment];

  return (
    <div
      className={`rounded-xl border ${c.border} ${c.bg} p-4 flex flex-col gap-2.5 transition-colors`}
    >
      <div className="flex items-center gap-2">
        <Icon size={15} className={c.accent} />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
          {label}
        </span>
      </div>
      <p className={`text-2xl font-extrabold ${c.text} leading-none`}>{value}</p>
      {progress !== undefined && (
        <div className="h-1.5 w-full rounded-full bg-black/5 overflow-hidden">
          <div
            className={`h-full rounded-full ${c.bar} transition-all duration-500`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      )}
      {sub && <p className="text-[11px] text-gray-500 leading-snug">{sub}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function BreakevenDisplay({ result, horizonYears }: BreakevenDisplayProps) {
  const {
    breakevenYear,
    confidenceScore,
    recommendation,
    buyProbabilityAtYear5,
    buyProbabilityAtYear10,
    finalNetWorthBuy,
    finalNetWorthRent,
  } = result;

  const overallSentiment = getSentiment(confidenceScore / 100);
  const heroColors = sentimentColors[overallSentiment];

  const medianSavings = finalNetWorthBuy - finalNetWorthRent;
  const savingsSentiment = getSentiment(
    medianSavings > 0 ? 0.8 : medianSavings < 0 ? 0.2 : 0.5,
  );

  const interpretation = buildInterpretation(result, horizonYears);

  return (
    <div className="flex flex-col gap-4">
      {/* ── Hero: breakeven year ──────────────────────────────────────────── */}
      <div
        className={`rounded-2xl border ${heroColors.border} ${heroColors.bg} px-6 py-6 sm:py-8 flex flex-col items-center text-center gap-2`}
      >
        <div className="flex items-center gap-2">
          {recommendation === 'buy' ? (
            <Home size={18} className={heroColors.accent} />
          ) : recommendation === 'rent' ? (
            <TrendingDown size={18} className={heroColors.accent} />
          ) : (
            <Clock size={18} className={heroColors.accent} />
          )}
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            Breakeven
          </span>
        </div>

        {breakevenYear ? (
          <>
            <p className={`text-5xl sm:text-6xl font-black ${heroColors.text} leading-none`}>
              Year {breakevenYear}
            </p>
            <p className="text-sm text-gray-500 max-w-md">
              Buying surpasses renting in net worth around year {breakevenYear}.
              After this point, ownership starts building more wealth.
            </p>
          </>
        ) : (
          <>
            <p className={`text-3xl sm:text-4xl font-black ${heroColors.text} leading-tight`}>
              Renting wins for {horizonYears}+ years
            </p>
            <p className="text-sm text-gray-500 max-w-md">
              Buying does not break even within the {horizonYears}-year simulation horizon.
              Renting and investing the difference comes out ahead.
            </p>
          </>
        )}
      </div>

      {/* ── Stat cards ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          icon={Target}
          label="P(Buy wins) at 5 yrs"
          value={`${Math.round(buyProbabilityAtYear5 * 100)}%`}
          sentiment={getSentiment(buyProbabilityAtYear5)}
          progress={Math.round(buyProbabilityAtYear5 * 100)}
          sub={
            buyProbabilityAtYear5 >= 0.6
              ? 'Buying is favoured even short-term'
              : buyProbabilityAtYear5 >= 0.4
                ? 'Too close to call at 5 years'
                : 'Renting is safer in the short term'
          }
        />

        <StatCard
          icon={TrendingUp}
          label={`P(Buy wins) at ${Math.min(10, horizonYears)} yrs`}
          value={`${Math.round(buyProbabilityAtYear10 * 100)}%`}
          sentiment={getSentiment(buyProbabilityAtYear10)}
          progress={Math.round(buyProbabilityAtYear10 * 100)}
          sub={
            buyProbabilityAtYear10 >= 0.6
              ? 'Buying pulls ahead long-term'
              : buyProbabilityAtYear10 >= 0.4
                ? 'Could go either way over a decade'
                : 'Renting stays ahead even after 10 years'
          }
        />

        <StatCard
          icon={PiggyBank}
          label={`Median savings at yr ${horizonYears}`}
          value={formatINR(Math.abs(medianSavings))}
          sentiment={savingsSentiment}
          sub={
            medianSavings > 0
              ? `Buying builds ${formatINR(medianSavings)} more net worth`
              : medianSavings < 0
                ? `Renting builds ${formatINR(Math.abs(medianSavings))} more net worth`
                : 'Both paths end up about the same'
          }
        />
      </div>

      {/* ── Interpretation ────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-gray-200 bg-white px-5 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">
          What this means
        </p>
        <p className="text-sm leading-relaxed text-gray-600">
          {interpretation}
        </p>
      </div>
    </div>
  );
}
