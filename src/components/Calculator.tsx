'use client';

import { useState, useCallback, useRef } from 'react';
import {
  Home,
  IndianRupee,
  Percent,
  Calendar,
  TrendingUp,
  RefreshCw,
  BarChart3,
  ChevronDown,
  Info,
  Settings2,
  Landmark,
  Wallet,
  LineChart,
} from 'lucide-react';
import CitySelector from './CitySelector';
import ResultsChart from './ResultsChart';
import BreakevenDisplay from './BreakevenDisplay';
import { getDefaultInputsForMatch } from '@/lib/cityData';
import { runMonteCarloSimulation } from '@/lib/monteCarloSimulation';
import type { CalculatorInputs, SimulationResult, LocationMatch } from '@/lib/types';

// ─────────────────────────────────────────────────────────────────────────────
// Indian number formatting
// ─────────────────────────────────────────────────────────────────────────────

/** Formats a number in the Indian lakh/crore system: 12,50,000 → ₹12.50 L */
function formatINR(value: number): string {
  if (value === 0) return '₹0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/** Formats for input display — raw number with Indian grouping */
function formatINRInput(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/** Parses an Indian-formatted string back to a number */
function parseINRInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// ─────────────────────────────────────────────────────────────────────────────
// Tooltip component
// ─────────────────────────────────────────────────────────────────────────────

function Tooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>();

  const show = () => {
    clearTimeout(timeout.current);
    setOpen(true);
  };
  const hide = () => {
    timeout.current = setTimeout(() => setOpen(false), 150);
  };

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={() => setOpen((o) => !o)}
        className="text-gray-300 hover:text-gray-500 transition-colors focus:outline-none"
        aria-label="More info"
      >
        <Info size={12} />
      </button>
      {open && (
        <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-50 w-56 rounded-lg bg-gray-800 px-3 py-2 text-[11px] leading-relaxed text-gray-100 shadow-lg pointer-events-none">
          {text}
          <span className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-[5px] border-x-transparent border-t-[5px] border-t-gray-800" />
        </span>
      )}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Field definitions
// ─────────────────────────────────────────────────────────────────────────────

type FieldFormat = 'inr' | 'percent' | 'years' | 'sqft' | 'plain';

interface FieldDef {
  key: keyof CalculatorInputs;
  label: string;
  tooltip: string;
  icon: React.ReactNode;
  format: FieldFormat;
  step: number;
  min: number;
  max?: number;
}

const PRIMARY_FIELDS: FieldDef[] = [
  {
    key: 'homePrice',
    label: 'Home Price',
    tooltip: 'Total purchase price of the property in INR. Auto-filled from zone data for a typical 2BHK (~950 sq ft).',
    icon: <Home size={14} />,
    format: 'inr',
    step: 100000,
    min: 0,
  },
  {
    key: 'monthlyRent',
    label: 'Monthly Rent',
    tooltip: 'Current monthly rent for a comparable 2BHK in the same area. Auto-filled from zone data.',
    icon: <IndianRupee size={14} />,
    format: 'inr',
    step: 1000,
    min: 0,
  },
];

interface AdvancedSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  fields: FieldDef[];
}

const ADVANCED_SECTIONS: AdvancedSection[] = [
  {
    id: 'loan',
    title: 'Loan',
    icon: <Landmark size={14} />,
    fields: [
      {
        key: 'downPaymentPercent',
        label: 'Down Payment',
        tooltip: 'Percentage of home price paid upfront. Indian banks typically require 20% minimum.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.01,
        min: 0.05,
        max: 1,
      },
      {
        key: 'loanInterestRate',
        label: 'Loan Interest Rate',
        tooltip: 'Annual home loan interest rate. Typical Indian rates: 8.25%–9.5% (2024–25).',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.0025,
        min: 0.01,
        max: 0.25,
      },
      {
        key: 'loanTenureYears',
        label: 'Loan Tenure',
        tooltip: 'Loan repayment period in years. Common options: 15, 20, or 30 years.',
        icon: <Calendar size={14} />,
        format: 'years',
        step: 1,
        min: 1,
        max: 30,
      },
    ],
  },
  {
    id: 'transaction',
    title: 'Transaction Costs',
    icon: <Wallet size={14} />,
    fields: [
      {
        key: 'stampDutyPercent',
        label: 'Stamp Duty',
        tooltip: 'One-time state tax on property purchase. Varies by state: Karnataka 5.5%, Maharashtra 6%, Tamil Nadu 7%.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.15,
      },
      {
        key: 'registrationChargePercent',
        label: 'Registration Fee',
        tooltip: 'One-time property registration charge, typically 1% of property value across most states.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.05,
      },
      {
        key: 'brokeragePercent',
        label: 'Brokerage',
        tooltip: 'One-time brokerage/agent fee for buying, typically 0.5%–1% of property value.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.05,
      },
    ],
  },
  {
    id: 'ownership',
    title: 'Ongoing Costs',
    icon: <Settings2 size={14} />,
    fields: [
      {
        key: 'propertyTaxRate',
        label: 'Property Tax',
        tooltip: 'Annual property tax as % of value. Indian metro range: 0.1%–0.8% depending on city and zone.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.001,
        min: 0,
        max: 0.05,
      },
      {
        key: 'maintenanceCostPercent',
        label: 'Maintenance',
        tooltip: 'Annual maintenance (society charges, repairs, insurance) as % of property value. Typically ~1%.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.001,
        min: 0,
        max: 0.05,
      },
      {
        key: 'inflationRate',
        label: 'Inflation Rate',
        tooltip: 'General CPI inflation rate. India 10-year average: ~5%. Used to discount future values.',
        icon: <Percent size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.2,
      },
    ],
  },
  {
    id: 'stochastic',
    title: 'Growth Assumptions',
    icon: <LineChart size={14} />,
    fields: [
      {
        key: 'rentGrowthMean',
        label: 'Rent Growth (mean)',
        tooltip: 'Expected annual rent increase. Indian metros see 3%–8% annual rent escalation.',
        icon: <TrendingUp size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.25,
      },
      {
        key: 'rentGrowthStdDev',
        label: 'Rent Growth (volatility)',
        tooltip: 'Year-to-year uncertainty in rent growth. Higher = wider simulation range. Default 2%.',
        icon: <BarChart3 size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.15,
      },
      {
        key: 'homeAppreciationMean',
        label: 'Home Appreciation (mean)',
        tooltip: 'Expected annual property value increase. India long-run avg: 5%–9% depending on city/zone.',
        icon: <TrendingUp size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.25,
      },
      {
        key: 'homeAppreciationStdDev',
        label: 'Home Appreciation (volatility)',
        tooltip: 'Year-to-year uncertainty in home value growth. Real estate is lumpy — default 4%.',
        icon: <BarChart3 size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.2,
      },
      {
        key: 'investmentReturnMean',
        label: 'Market Return (mean)',
        tooltip: 'Expected annual return on alternative investments (e.g. Nifty50 index). 10-year CAGR ~12%, conservative default 10%.',
        icon: <TrendingUp size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.3,
      },
      {
        key: 'investmentReturnStdDev',
        label: 'Market Return (volatility)',
        tooltip: 'Year-to-year uncertainty in market returns. Nifty50 annual stddev ~15%, but post-diversification default 6%.',
        icon: <BarChart3 size={14} />,
        format: 'percent',
        step: 0.005,
        min: 0,
        max: 0.25,
      },
    ],
  },
  {
    id: 'simulation',
    title: 'Simulation',
    icon: <BarChart3 size={14} />,
    fields: [
      {
        key: 'simulationYears',
        label: 'Horizon',
        tooltip: 'How many years to simulate. Buying typically needs 7+ years to break even in India.',
        icon: <Calendar size={14} />,
        format: 'years',
        step: 1,
        min: 1,
        max: 30,
      },
      {
        key: 'numberOfSimulations',
        label: 'Runs',
        tooltip: 'Number of Monte Carlo simulation runs. More runs = smoother percentile curves but slower. Default 1000.',
        icon: <BarChart3 size={14} />,
        format: 'plain',
        step: 100,
        min: 100,
        max: 10000,
      },
      {
        key: 'propertySizeSqFt',
        label: 'Property Size',
        tooltip: 'Size of the property in sq ft. Default ~950 for a typical 2BHK.',
        icon: <Home size={14} />,
        format: 'sqft',
        step: 50,
        min: 100,
        max: 10000,
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Defaults
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_INPUTS: CalculatorInputs = {
  cityId: 'bengaluru',
  zoneId: 'whitefield',
  homePrice: 8500000,
  propertySizeSqFt: 950,
  downPaymentPercent: 0.20,
  loanInterestRate: 0.085,
  loanTenureYears: 20,
  stampDutyPercent: 0.055,
  registrationChargePercent: 0.01,
  brokeragePercent: 0.01,
  propertyTaxRate: 0.005,
  maintenanceCostPercent: 0.01,
  monthlyRent: 32000,
  rentGrowthMean: 0.05,
  rentGrowthStdDev: 0.02,
  homeAppreciationMean: 0.06,
  homeAppreciationStdDev: 0.04,
  investmentReturnMean: 0.10,
  investmentReturnStdDev: 0.06,
  inflationRate: 0.05,
  numberOfSimulations: 1000,
  simulationYears: 10,
};

// ─────────────────────────────────────────────────────────────────────────────
// Input component
// ─────────────────────────────────────────────────────────────────────────────

function FieldInput({
  field,
  value,
  onChange,
  large = false,
}: {
  field: FieldDef;
  value: number;
  onChange: (key: keyof CalculatorInputs, value: number) => void;
  large?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const [rawText, setRawText] = useState('');

  // Display value depends on format
  const displayText = (() => {
    if (focused) return rawText;
    switch (field.format) {
      case 'inr':
        return formatINRInput(value);
      case 'percent':
        return (value * 100).toFixed(2);
      case 'years':
      case 'sqft':
      case 'plain':
        return value.toString();
    }
  })();

  const handleFocus = () => {
    setFocused(true);
    switch (field.format) {
      case 'inr':
        setRawText(value.toString());
        break;
      case 'percent':
        setRawText((value * 100).toFixed(2));
        break;
      default:
        setRawText(value.toString());
    }
  };

  const handleBlur = () => {
    setFocused(false);
    let parsed: number;
    switch (field.format) {
      case 'inr':
        parsed = parseINRInput(rawText);
        break;
      case 'percent':
        parsed = parseFloat(rawText) / 100;
        if (isNaN(parsed)) parsed = 0;
        break;
      default:
        parsed = parseFloat(rawText);
        if (isNaN(parsed)) parsed = 0;
    }
    if (field.max !== undefined) parsed = Math.min(parsed, field.max);
    parsed = Math.max(parsed, field.min);
    onChange(field.key, parsed);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRawText(e.target.value);
  };

  // Suffix label
  const suffix = (() => {
    switch (field.format) {
      case 'percent':
        return '%';
      case 'years':
        return 'yrs';
      case 'sqft':
        return 'sqft';
      default:
        return null;
    }
  })();

  // Below-field helper for INR
  const inrHelper =
    field.format === 'inr' && !focused && value > 0 ? formatINR(value) : null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <span className="text-indigo-400">{field.icon}</span>
        <label className={`${large ? 'text-sm font-semibold text-gray-700' : 'text-xs font-medium text-gray-500'} leading-none`}>
          {field.label}
        </label>
        <Tooltip text={field.tooltip} />
      </div>
      <div className="relative">
        {field.format === 'inr' && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">
            ₹
          </span>
        )}
        <input
          type="text"
          inputMode={field.format === 'inr' ? 'numeric' : 'decimal'}
          value={displayText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={handleChange}
          className={[
            'w-full rounded-lg border border-gray-200 text-gray-800 transition-colors',
            'focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100',
            field.format === 'inr' ? 'pl-7' : 'pl-3',
            suffix ? 'pr-12' : 'pr-3',
            large ? 'py-2.5 text-base font-semibold' : 'py-2 text-sm',
          ].join(' ')}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
      {inrHelper && (
        <span className="text-[11px] text-gray-400 leading-none pl-0.5">{inrHelper}</span>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Collapsible section
// ─────────────────────────────────────────────────────────────────────────────

function CollapsibleSection({
  section,
  inputs,
  onChange,
  defaultOpen = false,
}: {
  section: AdvancedSection;
  inputs: CalculatorInputs;
  onChange: (key: keyof CalculatorInputs, value: number) => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-gray-50/50 transition-colors"
      >
        <span className="text-gray-400">{section.icon}</span>
        <span className="text-xs font-semibold uppercase tracking-widest text-gray-400 flex-1">
          {section.title}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-300 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {section.fields.map((field) => (
            <FieldInput
              key={field.key}
              field={field}
              value={inputs[field.key] as number}
              onChange={onChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Calculator
// ─────────────────────────────────────────────────────────────────────────────

export default function Calculator() {
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const handleLocationSelect = useCallback((match: LocationMatch) => {
    const defaults = getDefaultInputsForMatch(match);
    setInputs((prev) => ({ ...prev, ...defaults }));
    setResult(null);
  }, []);

  const handleFieldChange = useCallback(
    (key: keyof CalculatorInputs, value: number) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
      setResult(null);
    },
    [],
  );

  const handleSimulate = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      const sim = runMonteCarloSimulation(inputs);
      setResult(sim);
      setLoading(false);
    }, 0);
  }, [inputs]);

  // ── EMI preview ────────────────────────────────────────────────────────────
  const loanAmount = inputs.homePrice * (1 - inputs.downPaymentPercent);
  const monthlyRate = inputs.loanInterestRate / 12;
  const numPayments = inputs.loanTenureYears * 12;
  const emi =
    monthlyRate > 0
      ? (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
        (Math.pow(1 + monthlyRate, numPayments) - 1)
      : loanAmount / numPayments;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6 lg:gap-8 items-start">
      {/* ── Left panel: inputs ── */}
      <div className="flex flex-col gap-5">
        {/* Location card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <CitySelector
            onSelect={handleLocationSelect}
            currentCityId={inputs.cityId}
            currentZoneId={inputs.zoneId}
          />
        </div>

        {/* Primary inputs card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PRIMARY_FIELDS.map((field) => (
              <FieldInput
                key={field.key}
                field={field}
                value={inputs[field.key] as number}
                onChange={handleFieldChange}
                large
              />
            ))}
          </div>

          {/* EMI quick preview */}
          <div className="flex items-center justify-between rounded-lg bg-indigo-50/60 border border-indigo-100 px-4 py-2.5">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-semibold">
                Estimated EMI
              </span>
              <span className="text-base font-bold text-indigo-700">{formatINR(emi)}/mo</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-semibold">
                Loan Amount
              </span>
              <span className="text-sm font-semibold text-indigo-600">
                {formatINR(loanAmount)}
              </span>
            </div>
          </div>

          {/* Run button */}
          <button
            onClick={handleSimulate}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-[0.98] transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Running {inputs.numberOfSimulations.toLocaleString()} simulations…
              </>
            ) : (
              <>
                <TrendingUp size={16} />
                Run Simulation
              </>
            )}
          </button>
        </div>

        {/* Advanced settings */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <button
            type="button"
            onClick={() => setAdvancedOpen((o) => !o)}
            className="w-full flex items-center gap-2 px-5 py-4 text-left hover:bg-gray-50/50 transition-colors"
          >
            <Settings2 size={15} className="text-gray-400" />
            <span className="text-sm font-semibold text-gray-600 flex-1">Advanced Settings</span>
            <span className="text-[10px] text-gray-400 font-medium mr-1">
              {advancedOpen ? 'Hide' : 'Show'}
            </span>
            <ChevronDown
              size={14}
              className={`text-gray-400 transition-transform duration-200 ${advancedOpen ? 'rotate-180' : ''}`}
            />
          </button>
          {advancedOpen && (
            <div className="px-4 pb-4 flex flex-col gap-2">
              {ADVANCED_SECTIONS.map((section) => (
                <CollapsibleSection
                  key={section.id}
                  section={section}
                  inputs={inputs}
                  onChange={handleFieldChange}
                  defaultOpen={section.id === 'loan'}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right panel: results ── */}
      <div className="flex flex-col gap-5">
        {result ? (
          <>
            <BreakevenDisplay result={result} horizonYears={inputs.simulationYears} />
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Net Worth Trajectory</h2>
              <ResultsChart result={result} />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 py-20 sm:py-28 text-center gap-4 px-6">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
              <TrendingUp size={28} className="text-indigo-300" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-gray-500 text-sm font-medium">No simulation yet</p>
              <p className="text-gray-400 text-xs max-w-xs mx-auto">
                Select a location, adjust your inputs, and click{' '}
                <strong className="text-gray-500">Run Simulation</strong> to compare buying vs renting.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
