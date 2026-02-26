import type { CalculatorInputs, SimulationResult, YearlySnapshot, YearlyPercentiles } from './types';

// ────────────────────────────────────────────────────────────────────────────────
// Seeded PRNG (xoshiro128** — fast, high-quality 32-bit generator)
// ────────────────────────────────────────────────────────────────────────────────

function createSeededRng(seed: number): () => number {
  // Splitmix32 to expand a single seed into four 32-bit state words
  function splitmix32(s: number): number {
    s |= 0;
    s = (s + 0x9e3779b9) | 0;
    let t = s ^ (s >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t = t ^ (t >>> 15);
    t = Math.imul(t, 0x735a2d97);
    t = t ^ (t >>> 15);
    return t >>> 0;
  }

  let s0 = splitmix32(seed);
  let s1 = splitmix32(s0);
  let s2 = splitmix32(s1);
  let s3 = splitmix32(s2);

  // xoshiro128** core
  return function next(): number {
    const result = Math.imul(s1 * 5, 7) >>> 0;
    const t = (s1 << 9) >>> 0;

    s2 ^= s0;
    s3 ^= s1;
    s1 ^= s2;
    s0 ^= s3;
    s2 ^= t;
    s3 = ((s3 << 11) | (s3 >>> 21)) >>> 0;

    // Return float in [0, 1)
    return (result >>> 0) / 4294967296;
  };
}

// ────────────────────────────────────────────────────────────────────────────────
// Box-Muller with seeded RNG
// ────────────────────────────────────────────────────────────────────────────────

function createGaussianSampler(rng: () => number): (mean: number, stdDev: number) => number {
  let hasSpare = false;
  let spare = 0;

  return function gaussian(mean: number, stdDev: number): number {
    if (hasSpare) {
      hasSpare = false;
      return mean + stdDev * spare;
    }

    let u: number, v: number, s: number;
    do {
      u = rng() * 2 - 1;
      v = rng() * 2 - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);

    const mul = Math.sqrt(-2.0 * Math.log(s) / s);
    spare = v * mul;
    hasSpare = true;
    return mean + stdDev * u * mul;
  };
}

// ────────────────────────────────────────────────────────────────────────────────
// EMI computation
// ────────────────────────────────────────────────────────────────────────────────

function computeEMI(principal: number, annualRate: number, tenureYears: number): number {
  const r = annualRate / 12;
  const n = tenureYears * 12;
  if (r === 0) return principal / n;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

// ────────────────────────────────────────────────────────────────────────────────
// Single simulation run
// ────────────────────────────────────────────────────────────────────────────────

function simulateRun(
  inputs: CalculatorInputs,
  gaussian: (mean: number, stdDev: number) => number,
): YearlySnapshot[] {
  const {
    homePrice,
    downPaymentPercent,
    loanInterestRate,
    loanTenureYears,
    monthlyRent,
    stampDutyPercent,
    registrationChargePercent,
    brokeragePercent,
    propertyTaxRate,
    maintenanceCostPercent,
    rentGrowthMean,
    rentGrowthStdDev,
    homeAppreciationMean,
    homeAppreciationStdDev,
    investmentReturnMean,
    investmentReturnStdDev,
    simulationYears,
  } = inputs;

  // ── Upfront calculations ──────────────────────────────────────────────────
  const downPayment = homePrice * downPaymentPercent;
  const loanAmount = homePrice - downPayment;
  const emi = computeEMI(loanAmount, loanInterestRate, loanTenureYears);
  const upfrontBuyCosts = homePrice * (stampDutyPercent + registrationChargePercent + brokeragePercent);

  // ── BUY state ─────────────────────────────────────────────────────────────
  let outstandingLoan = loanAmount;
  let cumulativeBuyCost = downPayment + upfrontBuyCosts;
  let currentHomeValue = homePrice;
  const monthlyLoanRate = loanInterestRate / 12;

  // ── RENT state ────────────────────────────────────────────────────────────
  // Renter starts with the capital they saved by not buying
  let portfolioValue = downPayment + upfrontBuyCosts;
  let cumulativeRentCost = 0;
  let currentMonthlyRent = monthlyRent;

  const snapshots: YearlySnapshot[] = [];

  for (let year = 1; year <= simulationYears; year++) {
    // ── Draw this year's stochastic rates ─────────────────────────────────
    const yearAppreciation = gaussian(homeAppreciationMean, homeAppreciationStdDev);
    const yearRentGrowth = gaussian(rentGrowthMean, rentGrowthStdDev);
    const yearInvestmentReturn = gaussian(investmentReturnMean, investmentReturnStdDev);
    const monthlyInvReturn = yearInvestmentReturn / 12;

    // ── Simulate 12 months ────────────────────────────────────────────────
    for (let m = 0; m < 12; m++) {
      // BUY: EMI payment & loan amortisation
      if (outstandingLoan > 0) {
        const interestPortion = outstandingLoan * monthlyLoanRate;
        const principalPortion = Math.min(emi - interestPortion, outstandingLoan);
        outstandingLoan = Math.max(0, outstandingLoan - principalPortion);
        cumulativeBuyCost += emi;
      }

      // RENT: pay rent, invest portfolio + savings
      cumulativeRentCost += currentMonthlyRent;

      // Monthly buyer outflow = EMI (or 0 if loan paid off) + prorated annual costs
      const monthlyOwnershipCost =
        (outstandingLoan > 0 ? emi : 0) +
        (currentHomeValue * (propertyTaxRate + maintenanceCostPercent)) / 12;

      // Renter invests the difference (can be negative if rent > ownership cost)
      const monthlySavings = monthlyOwnershipCost - currentMonthlyRent;
      portfolioValue = portfolioValue * (1 + monthlyInvReturn) + monthlySavings;
    }

    // ── Annual adjustments ────────────────────────────────────────────────

    // Buyer: property tax + maintenance are already accounted for monthly above;
    // track them in cumulative cost too
    const annualPropertyTax = currentHomeValue * propertyTaxRate;
    const annualMaintenance = currentHomeValue * maintenanceCostPercent;
    cumulativeBuyCost += annualPropertyTax + annualMaintenance;

    // Buyer: home appreciates
    currentHomeValue *= 1 + yearAppreciation;

    // Renter: rent grows
    currentMonthlyRent *= 1 + yearRentGrowth;

    // ── Snapshot ──────────────────────────────────────────────────────────
    const netWorthBuy = currentHomeValue - outstandingLoan;
    const netWorthRent = portfolioValue;

    snapshots.push({
      year,
      cumulativeBuyCost,
      propertyValue: currentHomeValue,
      outstandingLoan,
      netWorthBuy,
      cumulativeRentCost,
      alternativePortfolioValue: portfolioValue,
      netWorthRent,
    });
  }

  return snapshots;
}

// ────────────────────────────────────────────────────────────────────────────────
// Percentile helper
// ────────────────────────────────────────────────────────────────────────────────

function percentile(sorted: number[], p: number): number {
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  // Linear interpolation
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

// ────────────────────────────────────────────────────────────────────────────────
// Public API
// ────────────────────────────────────────────────────────────────────────────────

const DEFAULT_SEED = 42;

export function runMonteCarloSimulation(
  inputs: CalculatorInputs,
  seed: number = DEFAULT_SEED,
): SimulationResult {
  const rng = createSeededRng(seed);
  const gaussian = createGaussianSampler(rng);
  const numRuns = inputs.numberOfSimulations;
  const horizon = inputs.simulationYears;

  // ── Run all simulations ─────────────────────────────────────────────────
  const rawSimulations: YearlySnapshot[][] = [];
  for (let i = 0; i < numRuns; i++) {
    rawSimulations.push(simulateRun(inputs, gaussian));
  }

  // ── Compute per-year percentile distributions ───────────────────────────
  const yearlyPercentiles: YearlyPercentiles[] = [];

  for (let yearIdx = 0; yearIdx < horizon; yearIdx++) {
    // Collect (buy−rent) differences and absolute values across all runs
    const diffs: number[] = new Array(numRuns);
    const buyVals: number[] = new Array(numRuns);
    const rentVals: number[] = new Array(numRuns);
    let buyWins = 0;

    for (let r = 0; r < numRuns; r++) {
      const snap = rawSimulations[r][yearIdx];
      buyVals[r] = snap.netWorthBuy;
      rentVals[r] = snap.netWorthRent;
      diffs[r] = snap.netWorthBuy - snap.netWorthRent;
      if (diffs[r] > 0) buyWins++;
    }

    diffs.sort((a, b) => a - b);
    buyVals.sort((a, b) => a - b);
    rentVals.sort((a, b) => a - b);

    yearlyPercentiles.push({
      year: yearIdx + 1,
      p10: percentile(diffs, 0.10),
      p25: percentile(diffs, 0.25),
      p50: percentile(diffs, 0.50),
      p75: percentile(diffs, 0.75),
      p90: percentile(diffs, 0.90),
      buyProbability: buyWins / numRuns,
      buyP10: percentile(buyVals, 0.10),
      buyP25: percentile(buyVals, 0.25),
      buyP50: percentile(buyVals, 0.50),
      buyP75: percentile(buyVals, 0.75),
      buyP90: percentile(buyVals, 0.90),
      rentP10: percentile(rentVals, 0.10),
      rentP25: percentile(rentVals, 0.25),
      rentP50: percentile(rentVals, 0.50),
      rentP75: percentile(rentVals, 0.75),
      rentP90: percentile(rentVals, 0.90),
    });
  }

  // ── Breakeven: median year where p50(buy−rent) ≥ 0 ─────────────────────
  let breakevenYear: number | null = null;
  for (const yp of yearlyPercentiles) {
    if (yp.p50 >= 0) {
      breakevenYear = yp.year;
      break;
    }
  }

  // ── Milestone probabilities ─────────────────────────────────────────────
  const probAt = (yr: number): number => {
    if (yr > horizon) return 0;
    return yearlyPercentiles[yr - 1]?.buyProbability ?? 0;
  };

  const buyProbabilityAtYear5 = probAt(5);
  const buyProbabilityAtYear7 = probAt(7);
  const buyProbabilityAtYear10 = probAt(10);

  // ── Final-year summary ──────────────────────────────────────────────────
  const final = yearlyPercentiles[horizon - 1];
  const confidenceScore = Math.round(final.buyProbability * 100);

  let recommendation: 'buy' | 'rent' | 'neutral';
  if (confidenceScore >= 60) recommendation = 'buy';
  else if (confidenceScore <= 40) recommendation = 'rent';
  else recommendation = 'neutral';

  return {
    yearlyPercentiles,
    breakevenYear,
    buyProbabilityAtYear5,
    buyProbabilityAtYear7,
    buyProbabilityAtYear10,
    finalNetWorthBuy: final.buyP50,
    finalNetWorthRent: final.rentP50,
    recommendation,
    confidenceScore,
    rawSimulations,
  };
}
