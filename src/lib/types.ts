// ── Location data ──────────────────────────────────────────────────────────────

export interface ZoneData {
  zoneId: string;
  zoneName: string;
  pinCodes: string[];
  /** Median price per sq ft (INR) — 2024-2025 estimate */
  pricePerSqFt: number;
  /** Median all-in price for a 2BHK (~950 sq ft) in INR */
  median2BHKPrice: number;
  /** Average monthly rent for a 2BHK in INR */
  monthlyRent2BHK: number;
  /** Annual property tax as a fraction of property value */
  propertyTaxRate: number;
  /** Expected annual property price appreciation (e.g. 0.08) */
  propertyAppreciationRate: number;
  /** Expected annual rental inflation (e.g. 0.06) */
  rentalInflationRate: number;
  /** Annual maintenance cost as a fraction of property value */
  maintenanceCostRate: number;
  /** Current home loan interest rate (e.g. 0.0875) */
  homeLoanRate: number;
  /** Typical down-payment fraction (e.g. 0.20) */
  avgDownPaymentPercent: number;
  /** State stamp duty rate (one-time, fraction of property value) */
  stampDutyRate: number;
  /** Registration fee rate (one-time, fraction of property value) */
  registrationFeeRate: number;
}

export interface CityData {
  id: string;
  name: string;
  state: string;
  zones: ZoneData[];
}

/** Resolved result from a pin-code or city+zone lookup */
export interface LocationMatch {
  city: CityData;
  zone: ZoneData;
}

// ── Simulation inputs ──────────────────────────────────────────────────────────

export interface CalculatorInputs {
  /** Tracks the selected city id for display purposes */
  cityId: string;
  /** Tracks the selected zone id for display purposes */
  zoneId: string;

  // ─ Property ─
  homePrice: number;                     // total price in INR
  propertySizeSqFt: number;

  // ─ Loan ─
  downPaymentPercent: number;            // 0–1 (default 0.20)
  loanInterestRate: number;              // annual (default 0.085)
  loanTenureYears: number;              // default 20

  // ─ Transaction costs (one-time, as fraction of homePrice) ─
  stampDutyPercent: number;              // default 0.05–0.07
  registrationChargePercent: number;     // default 0.01
  brokeragePercent: number;              // default 0.01

  // ─ Ongoing ownership costs (annual, as fraction of current value) ─
  propertyTaxRate: number;               // default 0.001–0.005
  maintenanceCostPercent: number;        // default 0.01

  // ─ Rent ─
  monthlyRent: number;                   // current monthly rent in INR

  // ─ Stochastic parameters (mean + stddev) ─
  rentGrowthMean: number;               // default 0.05
  rentGrowthStdDev: number;             // default 0.02
  homeAppreciationMean: number;         // default 0.06
  homeAppreciationStdDev: number;       // default 0.04
  investmentReturnMean: number;         // default 0.10 (Nifty50 proxy)
  investmentReturnStdDev: number;       // default 0.06
  inflationRate: number;                // default 0.05

  // ─ Simulation parameters ─
  numberOfSimulations: number;           // default 1000
  simulationYears: number;              // default 10
}

// ── Simulation output ──────────────────────────────────────────────────────────

/** Snapshot of a single simulation run at a given year */
export interface YearlySnapshot {
  year: number;
  // Buy scenario
  cumulativeBuyCost: number;
  propertyValue: number;
  outstandingLoan: number;
  netWorthBuy: number;
  // Rent scenario
  cumulativeRentCost: number;
  alternativePortfolioValue: number;
  netWorthRent: number;
}

/** Percentile distribution at a single year across all runs */
export interface YearlyPercentiles {
  year: number;
  /** buy_net_worth − rent_net_worth at each percentile */
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  /** Fraction of runs where buying is ahead at this year (0–1) */
  buyProbability: number;
  /** Absolute net-worth percentiles for charting */
  buyP10: number;
  buyP25: number;
  buyP50: number;
  buyP75: number;
  buyP90: number;
  rentP10: number;
  rentP25: number;
  rentP50: number;
  rentP75: number;
  rentP90: number;
}

export interface SimulationResult {
  /** Percentile distributions for every year 1..simulationYears */
  yearlyPercentiles: YearlyPercentiles[];

  /** Median year where buying first surpasses renting (null if never) */
  breakevenYear: number | null;

  /** P(buy > rent) at milestone years */
  buyProbabilityAtYear5: number;
  buyProbabilityAtYear7: number;
  buyProbabilityAtYear10: number;

  /** Median net-worth at final year */
  finalNetWorthBuy: number;
  finalNetWorthRent: number;

  /** Overall recommendation derived from confidence at horizon */
  recommendation: 'buy' | 'rent' | 'neutral';
  /** Percentage of simulations where buying wins at the horizon (0–100) */
  confidenceScore: number;

  /** Raw per-run data for downstream analysis/charting */
  rawSimulations: YearlySnapshot[][];
}
