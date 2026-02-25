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

// ── Calculator ─────────────────────────────────────────────────────────────────

export interface CalculatorInputs {
  /** Tracks the selected city id for display purposes */
  cityId: string;
  /** Tracks the selected zone id for display purposes */
  zoneId: string;
  propertySizeSqFt: number;
  propertyPrice: number;            // total price in INR
  downPaymentPercent: number;       // 0–1
  homeLoanRate: number;             // annual, e.g. 0.0875
  loanTenureYears: number;
  monthlyRent: number;              // current monthly rent
  rentalInflationRate: number;      // annual, e.g. 0.05
  propertyAppreciationRate: number; // annual, e.g. 0.07
  propertyTaxRate: number;
  maintenanceCostRate: number;
  alternativeInvestmentReturn: number; // annual, e.g. 0.12
  investmentHorizonYears: number;
  stampDutyRate: number;            // one-time, e.g. 0.06
  registrationFeeRate: number;      // one-time, e.g. 0.01
  brokerageRate: number;            // one-time buying cost, e.g. 0.01
}

// ── Simulation output ──────────────────────────────────────────────────────────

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

export interface SimulationResult {
  breakevenYear: number | null;
  percentileLow: YearlySnapshot[];   // 10th percentile
  percentileMid: YearlySnapshot[];   // 50th percentile
  percentileHigh: YearlySnapshot[];  // 90th percentile
  finalNetWorthBuy: number;
  finalNetWorthRent: number;
  recommendation: 'buy' | 'rent' | 'neutral';
  confidenceScore: number;           // 0–100
}
