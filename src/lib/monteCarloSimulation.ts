import type { CalculatorInputs, SimulationResult, YearlySnapshot } from './types';

const SIMULATION_RUNS = 1000;

/** Box-Muller transform to sample from N(mean, std) */
function gaussianRandom(mean: number, std: number): number {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * std;
}

/** Compute monthly EMI for a home loan */
function computeEMI(principal: number, annualRate: number, tenureYears: number): number {
  const r = annualRate / 12;
  const n = tenureYears * 12;
  if (r === 0) return principal / n;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/**
 * Simulate a single run. Returns year-by-year snapshots.
 * We perturb appreciation, inflation, and investment return with Gaussian noise.
 */
function simulateRun(inputs: CalculatorInputs): YearlySnapshot[] {
  const {
    propertyPrice,
    downPaymentPercent,
    homeLoanRate,
    loanTenureYears,
    monthlyRent,
    rentalInflationRate,
    propertyAppreciationRate,
    propertyTaxRate,
    maintenanceCostRate,
    alternativeInvestmentReturn,
    investmentHorizonYears,
    stampDutyRate,
    registrationFeeRate,
    brokerageRate,
  } = inputs;

  // Stochastic perturbations (σ ~25% of the mean parameter)
  const annualAppreciation = gaussianRandom(propertyAppreciationRate, propertyAppreciationRate * 0.25);
  const annualRentalInflation = gaussianRandom(rentalInflationRate, rentalInflationRate * 0.25);
  const annualInvestmentReturn = gaussianRandom(alternativeInvestmentReturn, alternativeInvestmentReturn * 0.25);

  const downPayment = propertyPrice * downPaymentPercent;
  const loanAmount = propertyPrice - downPayment;
  const emi = computeEMI(loanAmount, homeLoanRate, loanTenureYears);

  // One-time buying costs paid upfront
  const oneTimeCosts = propertyPrice * (stampDutyRate + registrationFeeRate + brokerageRate);

  // --- BUY scenario state ---
  let outstandingLoan = loanAmount;
  let cumulativeBuyCost = downPayment + oneTimeCosts;
  let currentPropertyValue = propertyPrice;

  // --- RENT scenario state ---
  let currentMonthlyRent = monthlyRent;
  let cumulativeRentCost = 0;
  // The renter invests the down payment + one-time costs they saved
  let portfolioValue = downPayment + oneTimeCosts;

  const snapshots: YearlySnapshot[] = [];

  const monthlyInvestmentReturn = annualInvestmentReturn / 12;
  const r = homeLoanRate / 12;

  for (let year = 1; year <= investmentHorizonYears; year++) {
    // Simulate 12 months
    for (let m = 0; m < 12; m++) {
      // --- BUY ---
      if (outstandingLoan > 0) {
        const interestPortion = outstandingLoan * r;
        const principalPortion = Math.min(emi - interestPortion, outstandingLoan);
        outstandingLoan = Math.max(0, outstandingLoan - principalPortion);
        cumulativeBuyCost += emi;
      }

      // --- RENT ---
      cumulativeRentCost += currentMonthlyRent;

      // Renter invests the difference: EMI – rent (if positive) goes into portfolio
      const monthlySavings = emi - currentMonthlyRent;
      portfolioValue = portfolioValue * (1 + monthlyInvestmentReturn) + monthlySavings;
    }

    // Annual costs for buyer
    const annualPropertyTax = currentPropertyValue * propertyTaxRate;
    const annualMaintenance = currentPropertyValue * maintenanceCostRate;
    cumulativeBuyCost += annualPropertyTax + annualMaintenance;

    // Annual appreciation for buyer
    currentPropertyValue *= 1 + annualAppreciation;

    // Annual rental inflation
    currentMonthlyRent *= 1 + annualRentalInflation;

    const netWorthBuy = currentPropertyValue - outstandingLoan;
    const netWorthRent = portfolioValue;

    snapshots.push({
      year,
      cumulativeBuyCost,
      propertyValue: currentPropertyValue,
      outstandingLoan,
      netWorthBuy,
      cumulativeRentCost,
      alternativePortfolioValue: portfolioValue,
      netWorthRent,
    });
  }

  return snapshots;
}

/**
 * Run Monte Carlo simulation and return percentile bands + summary stats.
 */
export function runMonteCarloSimulation(inputs: CalculatorInputs): SimulationResult {
  const allRuns: YearlySnapshot[][] = [];

  for (let i = 0; i < SIMULATION_RUNS; i++) {
    allRuns.push(simulateRun(inputs));
  }

  const horizon = inputs.investmentHorizonYears;

  // For each year, compute percentile net worth values
  const percentileLow: YearlySnapshot[] = [];
  const percentileMid: YearlySnapshot[] = [];
  const percentileHigh: YearlySnapshot[] = [];

  for (let yearIdx = 0; yearIdx < horizon; yearIdx++) {
    const buyValues = allRuns.map((r) => r[yearIdx].netWorthBuy).sort((a, b) => a - b);
    const rentValues = allRuns.map((r) => r[yearIdx].netWorthRent).sort((a, b) => a - b);

    const p10 = Math.floor(SIMULATION_RUNS * 0.1);
    const p50 = Math.floor(SIMULATION_RUNS * 0.5);
    const p90 = Math.floor(SIMULATION_RUNS * 0.9);

    const baseSnapshot = allRuns[p50][yearIdx];

    percentileLow.push({
      ...baseSnapshot,
      netWorthBuy: buyValues[p10],
      netWorthRent: rentValues[p10],
    });
    percentileMid.push({
      ...baseSnapshot,
      netWorthBuy: buyValues[p50],
      netWorthRent: rentValues[p50],
    });
    percentileHigh.push({
      ...baseSnapshot,
      netWorthBuy: buyValues[p90],
      netWorthRent: rentValues[p90],
    });
  }

  // Breakeven: first year where median buy net worth > median rent net worth
  let breakevenYear: number | null = null;
  for (const snap of percentileMid) {
    if (snap.netWorthBuy >= snap.netWorthRent) {
      breakevenYear = snap.year;
      break;
    }
  }

  // Confidence: fraction of runs where buy wins at horizon
  const finalBuyValues = allRuns.map((r) => r[horizon - 1].netWorthBuy);
  const finalRentValues = allRuns.map((r) => r[horizon - 1].netWorthRent);
  const buyWinsCount = finalBuyValues.filter((b, i) => b > finalRentValues[i]).length;
  const confidenceScore = Math.round((buyWinsCount / SIMULATION_RUNS) * 100);

  const finalNetWorthBuy = percentileMid[horizon - 1].netWorthBuy;
  const finalNetWorthRent = percentileMid[horizon - 1].netWorthRent;

  let recommendation: 'buy' | 'rent' | 'neutral';
  if (confidenceScore >= 60) recommendation = 'buy';
  else if (confidenceScore <= 40) recommendation = 'rent';
  else recommendation = 'neutral';

  return {
    breakevenYear,
    percentileLow,
    percentileMid,
    percentileHigh,
    finalNetWorthBuy,
    finalNetWorthRent,
    recommendation,
    confidenceScore,
  };
}
