export interface City {
  id: string;
  name: string;
  state: string;
  avgPropertyPricePerSqFt: number;
  avgRentPerSqFt: number;
  propertyAppreciationRate: number;
  rentalYield: number;
  propertyTax: number;
  maintenanceCostRate: number;
  avgDownPaymentPercent: number;
  homeLoanRate: number;
  rentalInflationRate: number;
}

export interface CalculatorInputs {
  cityId: string;
  propertySizeSqFt: number;
  propertyPrice: number;           // total price in INR
  downPaymentPercent: number;      // 0–1
  homeLoanRate: number;            // annual, e.g. 0.0875
  loanTenureYears: number;
  monthlyRent: number;             // current monthly rent
  rentalInflationRate: number;     // annual, e.g. 0.05
  propertyAppreciationRate: number;// annual, e.g. 0.07
  propertyTaxRate: number;
  maintenanceCostRate: number;
  alternativeInvestmentReturn: number; // annual, e.g. 0.12
  investmentHorizonYears: number;
  stampDutyRate: number;           // one-time, e.g. 0.06
  registrationFeeRate: number;     // one-time, e.g. 0.01
  brokerageRate: number;           // one-time buying cost, e.g. 0.01
}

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
