'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Home, TrendingUp, Share2, Check, ChevronDown } from 'lucide-react';
import Calculator, { DEFAULT_INPUTS } from '@/components/Calculator';
import ResultsChart from '@/components/ResultsChart';
import BreakevenDisplay from '@/components/BreakevenDisplay';
import { useSimulationWorker } from '@/lib/useSimulationWorker';
import type { CalculatorInputs, SimulationResult } from '@/lib/types';

// ─────────────────────────────────────────────────────────────────────────────
// URL ↔ Inputs serialisation (share links)
// ─────────────────────────────────────────────────────────────────────────────

/** Readable param names → CalculatorInputs keys */
const PARAM_MAP: [string, keyof CalculatorInputs][] = [
  ['city', 'cityId'],
  ['zone', 'zoneId'],
  ['price', 'homePrice'],
  ['sqft', 'propertySizeSqFt'],
  ['down', 'downPaymentPercent'],
  ['rate', 'loanInterestRate'],
  ['tenure', 'loanTenureYears'],
  ['stamp', 'stampDutyPercent'],
  ['reg', 'registrationChargePercent'],
  ['brokerage', 'brokeragePercent'],
  ['ptax', 'propertyTaxRate'],
  ['maint', 'maintenanceCostPercent'],
  ['rent', 'monthlyRent'],
  ['rentgr', 'rentGrowthMean'],
  ['rentsd', 'rentGrowthStdDev'],
  ['appgr', 'homeAppreciationMean'],
  ['appsd', 'homeAppreciationStdDev'],
  ['invgr', 'investmentReturnMean'],
  ['invsd', 'investmentReturnStdDev'],
  ['inflation', 'inflationRate'],
  ['sims', 'numberOfSimulations'],
  ['years', 'simulationYears'],
];

function encodeInputsToParams(inputs: CalculatorInputs): string {
  const params = new URLSearchParams();
  for (const [param, key] of PARAM_MAP) {
    const val = inputs[key];
    const def = DEFAULT_INPUTS[key];
    // Only encode non-default values to keep URL short
    if (val !== def) {
      params.set(param, String(val));
    }
  }
  return params.toString();
}

function decodeParamsToInputs(search: string): CalculatorInputs | null {
  const params = new URLSearchParams(search);
  // Return null if there are no recognised params at all
  let found = false;
  const inputs = { ...DEFAULT_INPUTS };

  for (const [param, key] of PARAM_MAP) {
    const raw = params.get(param);
    if (raw == null) continue;
    found = true;
    if (key === 'cityId' || key === 'zoneId') {
      (inputs as Record<string, unknown>)[key] = raw;
    } else {
      const num = parseFloat(raw);
      if (!isNaN(num)) {
        (inputs as Record<string, unknown>)[key] = num;
      }
    }
  }

  return found ? inputs : null;
}

/** Push current inputs into the address bar without a navigation */
function syncUrlToInputs(inputs: CalculatorInputs) {
  const qs = encodeInputsToParams(inputs);
  const url = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
  window.history.replaceState(null, '', url);
}

// ─────────────────────────────────────────────────────────────────────────────
// FAQ data
// ─────────────────────────────────────────────────────────────────────────────

const FAQ_ITEMS = [
  {
    q: 'What is a Monte Carlo simulation?',
    a: 'Instead of plugging in a single "expected" growth rate, we run 1,000 independent scenarios where rent growth, home appreciation, and investment returns each vary randomly year-to-year according to a normal distribution. This gives you a probability distribution of outcomes rather than a single misleading number.',
  },
  {
    q: 'Where does the city/zone data come from?',
    a: 'Median property prices, rents, and tax rates are approximate 2024-2025 estimates compiled from publicly available market reports, broker listings, and government sources for 50 neighbourhoods across Bengaluru, Mumbai, Delhi NCR, Chennai, and Kolkata. They are meant as reasonable starting points — you should adjust them to match your specific situation.',
  },
  {
    q: 'How is buying net worth calculated?',
    a: 'Each year: you pay EMI (interest + principal), property tax, and maintenance. The home value appreciates stochastically. Your net worth from buying = current home value minus outstanding loan balance.',
  },
  {
    q: 'How is renting net worth calculated?',
    a: 'As a renter, you start with the capital you would have spent on the down payment and transaction costs (stamp duty, registration, brokerage). Each month you pay rent, and invest the difference between what a buyer would spend (EMI + property tax + maintenance) and your rent into a market portfolio. Your net worth = portfolio value.',
  },
  {
    q: 'What does the "breakeven year" mean?',
    a: 'It is the first year in the simulation where the median buying net worth exceeds the median renting net worth. Before this year, renting is generally ahead. If it says "Renting wins for 10+ years", buying never catches up within the simulation horizon.',
  },
  {
    q: 'Why do results change when I adjust the volatility (std dev)?',
    a: 'Higher volatility widens the range of possible outcomes. With low volatility, most scenarios cluster near the mean. With high volatility, the 25th and 75th percentile bands spread apart, and the probability of either path winning shifts. Real-world uncertainty is significant — the defaults reflect this.',
  },
  {
    q: 'Does this account for tax benefits on home loans?',
    a: 'Not yet. Section 80C (principal, up to ₹1.5L) and Section 24(b) (interest, up to ₹2L) deductions can reduce the effective cost of buying. We plan to add this in a future update. For now, the buying path is slightly conservative.',
  },
  {
    q: 'Should I use this as financial advice?',
    a: 'No. This is an educational tool that illustrates how different assumptions affect the rent-vs-buy decision. Real-world factors — job mobility, family needs, emotional value of ownership, and specific neighbourhood dynamics — matter enormously and are not captured here. Consult a qualified financial advisor before making major decisions.',
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start gap-3 py-4 text-left group"
      >
        <ChevronDown
          size={16}
          className={`mt-0.5 shrink-0 text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
        <span className="text-sm font-semibold text-gray-700 group-hover:text-indigo-600 transition-colors">
          {q}
        </span>
      </button>
      {open && (
        <div className="pl-7 pb-4 pr-4">
          <p className="text-sm text-gray-500 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Share button
// ─────────────────────────────────────────────────────────────────────────────

function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    const url = window.location.href;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    } else {
      // Fallback for older browsers
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, []);

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50 active:scale-[0.97] transition"
    >
      {copied ? (
        <>
          <Check size={15} className="text-emerald-500" />
          <span className="text-emerald-600">Copied!</span>
        </>
      ) : (
        <>
          <Share2 size={15} />
          Copy Link
        </>
      )}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function HomePage() {
  // ── Hydrate inputs from URL query params on mount ─────────────────────────
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const hasHydrated = useRef(false);
  const { run: runSimulation } = useSimulationWorker();

  // ── Hydrate from URL & auto-run if params present ─────────────────────────

  const runWithInputs = useCallback(
    (inp: CalculatorInputs) => {
      setLoading(true);
      syncUrlToInputs(inp);
      runSimulation(inp).then((sim) => {
        setResult(sim);
        setLoading(false);
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      });
    },
    [runSimulation],
  );

  useEffect(() => {
    if (hasHydrated.current) return;
    hasHydrated.current = true;

    const decoded = decodeParamsToInputs(window.location.search);
    if (decoded) {
      setInputs(decoded);
      // Auto-run simulation from shared link
      runWithInputs(decoded);
    }
  }, [runWithInputs]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleInputsChange = useCallback((next: CalculatorInputs) => {
    setInputs(next);
    setResult(null);
  }, []);

  const handleSimulate = useCallback(() => {
    runWithInputs(inputs);
  }, [inputs, runWithInputs]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-gray-200 bg-white shadow-sm sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 text-white">
              <Home size={17} />
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900 leading-tight">Rent vs Buy India</h1>
              <p className="text-[11px] text-gray-400 hidden sm:block">Monte Carlo Decision Engine</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400">
            <TrendingUp size={13} />
            <span>1,000 simulated scenarios per run</span>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-indigo-50 via-white to-violet-50 border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 text-center">
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight mb-3">
            Should You Rent or Buy in India?
          </h2>
          <p className="text-gray-500 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Enter your city, budget & assumptions. Our Monte Carlo engine runs{' '}
            <strong className="text-gray-700">1,000 simulations</strong> with realistic uncertainty
            to give you a probabilistic recommendation — not just a single number.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-5 text-[11px] sm:text-xs text-gray-400">
            <span className="rounded-full border border-gray-200 bg-white px-2.5 py-1">50 neighbourhoods</span>
            <span className="rounded-full border border-gray-200 bg-white px-2.5 py-1">5 metro cities</span>
            <span className="rounded-full border border-gray-200 bg-white px-2.5 py-1">2024-25 data</span>
          </div>
        </div>
      </section>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6 lg:gap-8 items-start">
          {/* Left panel: inputs */}
          <Calculator
            inputs={inputs}
            onInputsChange={handleInputsChange}
            loading={loading}
            onSimulate={handleSimulate}
          />

          {/* Right panel: results */}
          <div className="flex flex-col gap-5">
            {result ? (
              <div ref={resultsRef} className="flex flex-col gap-5 scroll-mt-20">
                {/* Share bar */}
                <div className="flex items-center justify-between animate-fade-in-up">
                  <h2 className="text-lg font-bold text-gray-800">Results</h2>
                  <CopyLinkButton />
                </div>

                {/* Breakeven display */}
                <div className="animate-fade-in-up animate-delay-100">
                  <BreakevenDisplay result={result} horizonYears={inputs.simulationYears} />
                </div>

                {/* Charts */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 animate-fade-in-up animate-delay-300">
                  <ResultsChart result={result} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 py-20 sm:py-28 text-center gap-4 px-6">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  <TrendingUp size={28} className="text-indigo-300" />
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-gray-500 text-sm font-medium">No simulation yet</p>
                  <p className="text-gray-400 text-xs max-w-xs mx-auto">
                    Select a location, adjust your inputs, and click{' '}
                    <strong className="text-gray-500">Run Simulation</strong> to compare buying
                    vs renting.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <section className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1 text-center">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-gray-400 mb-8 text-center">
            How the simulation works and what the numbers mean
          </p>
          <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden bg-white">
            {FAQ_ITEMS.map((item) => (
              <FAQItem key={item.q} q={item.q} a={item.a} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-200 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4">
          {/* Disclaimer */}
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3">
            <p className="text-xs text-amber-800 leading-relaxed">
              <strong>Disclaimer:</strong> This tool is for educational and informational purposes
              only. It does not constitute financial, investment, or legal advice. City and
              neighbourhood data is approximate. Real-world outcomes depend on many factors not
              modelled here. Always consult a qualified financial advisor before making property
              purchase decisions.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
            <p>Built with Next.js 14 &middot; Recharts &middot; Monte Carlo simulation</p>
            <p>&copy; {new Date().getFullYear()} Rent vs Buy India. Not financial advice.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
