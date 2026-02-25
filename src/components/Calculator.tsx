'use client';

import { useState, useCallback } from 'react';
import { Home, DollarSign, Percent, Calendar, TrendingUp, RefreshCw } from 'lucide-react';
import CitySelector from './CitySelector';
import ResultsChart from './ResultsChart';
import BreakevenDisplay from './BreakevenDisplay';
import { getDefaultInputsForMatch } from '@/lib/cityData';
import { runMonteCarloSimulation } from '@/lib/monteCarloSimulation';
import type { CalculatorInputs, SimulationResult, LocationMatch } from '@/lib/types';

const DEFAULT_INPUTS: CalculatorInputs = {
  cityId: 'bengaluru',
  zoneId: 'whitefield',
  propertySizeSqFt: 950,
  propertyPrice: 8500000,
  downPaymentPercent: 0.20,
  homeLoanRate: 0.0875,
  loanTenureYears: 20,
  monthlyRent: 32000,
  rentalInflationRate: 0.06,
  propertyAppreciationRate: 0.09,
  propertyTaxRate: 0.005,
  maintenanceCostRate: 0.01,
  alternativeInvestmentReturn: 0.12,
  investmentHorizonYears: 20,
  stampDutyRate: 0.055,
  registrationFeeRate: 0.01,
  brokerageRate: 0.01,
};

interface FieldConfig {
  key: keyof CalculatorInputs;
  label: string;
  type: 'number';
  icon: React.ReactNode;
  step: number;
  min: number;
  format: 'inr' | 'percent' | 'years' | 'sqft' | 'plain';
  section: string;
}

const FIELDS: FieldConfig[] = [
  { key: 'propertyPrice', label: 'Property Price (₹)', type: 'number', icon: <Home size={14} />, step: 100000, min: 0, format: 'inr', section: 'Property' },
  { key: 'propertySizeSqFt', label: 'Size (sq ft)', type: 'number', icon: <Home size={14} />, step: 50, min: 100, format: 'sqft', section: 'Property' },
  { key: 'downPaymentPercent', label: 'Down Payment (%)', type: 'number', icon: <Percent size={14} />, step: 0.01, min: 0.05, format: 'percent', section: 'Loan' },
  { key: 'homeLoanRate', label: 'Home Loan Rate (%)', type: 'number', icon: <Percent size={14} />, step: 0.005, min: 0.01, format: 'percent', section: 'Loan' },
  { key: 'loanTenureYears', label: 'Loan Tenure (yrs)', type: 'number', icon: <Calendar size={14} />, step: 1, min: 1, format: 'years', section: 'Loan' },
  { key: 'stampDutyRate', label: 'Stamp Duty (%)', type: 'number', icon: <Percent size={14} />, step: 0.005, min: 0, format: 'percent', section: 'Transaction Costs' },
  { key: 'registrationFeeRate', label: 'Registration Fee (%)', type: 'number', icon: <Percent size={14} />, step: 0.005, min: 0, format: 'percent', section: 'Transaction Costs' },
  { key: 'brokerageRate', label: 'Brokerage (%)', type: 'number', icon: <Percent size={14} />, step: 0.005, min: 0, format: 'percent', section: 'Transaction Costs' },
  { key: 'monthlyRent', label: 'Monthly Rent (₹)', type: 'number', icon: <DollarSign size={14} />, step: 1000, min: 0, format: 'inr', section: 'Rent' },
  { key: 'rentalInflationRate', label: 'Rent Inflation (%/yr)', type: 'number', icon: <Percent size={14} />, step: 0.005, min: 0, format: 'percent', section: 'Rent' },
  { key: 'propertyAppreciationRate', label: 'Property Appreciation (%/yr)', type: 'number', icon: <TrendingUp size={14} />, step: 0.005, min: 0, format: 'percent', section: 'Returns' },
  { key: 'alternativeInvestmentReturn', label: 'Market Return (%/yr)', type: 'number', icon: <TrendingUp size={14} />, step: 0.005, min: 0, format: 'percent', section: 'Returns' },
  { key: 'propertyTaxRate', label: 'Property Tax (%/yr)', type: 'number', icon: <Percent size={14} />, step: 0.001, min: 0, format: 'percent', section: 'Ongoing Costs' },
  { key: 'maintenanceCostRate', label: 'Maintenance (%/yr)', type: 'number', icon: <Percent size={14} />, step: 0.001, min: 0, format: 'percent', section: 'Ongoing Costs' },
  { key: 'investmentHorizonYears', label: 'Investment Horizon (yrs)', type: 'number', icon: <Calendar size={14} />, step: 1, min: 1, format: 'years', section: 'Horizon' },
];

function displayValue(value: number, format: FieldConfig['format']): string {
  if (format === 'percent') return (value * 100).toFixed(2);
  return value.toString();
}

function parseValue(raw: string, format: FieldConfig['format']): number {
  const num = parseFloat(raw);
  if (isNaN(num)) return 0;
  if (format === 'percent') return num / 100;
  return num;
}

export default function Calculator() {
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLocationSelect = useCallback((match: LocationMatch) => {
    const defaults = getDefaultInputsForMatch(match);
    setInputs((prev) => ({ ...prev, ...defaults }));
    setResult(null);
  }, []);

  const handleFieldChange = useCallback(
    (key: keyof CalculatorInputs, raw: string, format: FieldConfig['format']) => {
      const value = parseValue(raw, format);
      setInputs((prev) => ({ ...prev, [key]: value }));
      setResult(null);
    },
    []
  );

  const handleSimulate = useCallback(() => {
    setLoading(true);
    // Yield to browser to paint the loading state before heavy computation
    setTimeout(() => {
      const sim = runMonteCarloSimulation(inputs);
      setResult(sim);
      setLoading(false);
    }, 0);
  }, [inputs]);

  const seen = new Set<string>();
  const sections = FIELDS.map((f) => f.section).filter(
    (s) => (seen.has(s) ? false : seen.add(s) && true)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8 items-start">
      {/* ── Left panel: inputs ── */}
      <aside className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-6">
        {/* Location selector */}
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-400 border-b pb-1">
            Location
          </h3>
          <CitySelector
            onSelect={handleLocationSelect}
            currentCityId={inputs.cityId}
            currentZoneId={inputs.zoneId}
          />
        </div>

        {/* Numeric input sections */}
        {sections.map((section) => {
          const sectionFields = FIELDS.filter((f) => f.section === section);
          return (
            <div key={section} className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-400 border-b pb-1">
                {section}
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {sectionFields.map((field) => (
                  <div key={field.key} className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-gray-600 flex items-center gap-1">
                      <span className="text-indigo-400">{field.icon}</span>
                      {field.label}
                    </label>
                    <input
                      type="number"
                      step={field.format === 'percent' ? field.step * 100 : field.step}
                      min={field.format === 'percent' ? field.min * 100 : field.min}
                      value={displayValue(inputs[field.key] as number, field.format)}
                      onChange={(e) => handleFieldChange(field.key, e.target.value, field.format)}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        <button
          onClick={handleSimulate}
          disabled={loading}
          className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-95 transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <RefreshCw size={16} className="animate-spin" />
              Simulating…
            </>
          ) : (
            <>
              <TrendingUp size={16} />
              Run Simulation
            </>
          )}
        </button>
      </aside>

      {/* ── Right panel: results ── */}
      <main className="flex flex-col gap-6">
        {result ? (
          <>
            <BreakevenDisplay result={result} horizonYears={inputs.investmentHorizonYears} />
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Net Worth Trajectory</h2>
              <ResultsChart result={result} />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 h-64 text-center gap-3">
            <TrendingUp size={36} className="text-gray-300" />
            <p className="text-gray-400 text-sm">
              Select a location and click <strong>Run Simulation</strong> to see results.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
