import citiesJson from '@/data/indianMetroCities.json';
import type { City, CalculatorInputs } from './types';

export const cities: City[] = citiesJson as City[];

export function getCityById(id: string): City | undefined {
  return cities.find((c) => c.id === id);
}

/**
 * Pre-fill calculator defaults from city data.
 * Assumes a 1000 sq ft property.
 */
export function getDefaultInputsForCity(cityId: string): Partial<CalculatorInputs> {
  const city = getCityById(cityId);
  if (!city) return {};

  const sizeSqFt = 1000;
  const propertyPrice = city.avgPropertyPricePerSqFt * sizeSqFt;

  return {
    cityId,
    propertySizeSqFt: sizeSqFt,
    propertyPrice,
    downPaymentPercent: city.avgDownPaymentPercent,
    homeLoanRate: city.homeLoanRate,
    loanTenureYears: 20,
    monthlyRent: city.avgRentPerSqFt * sizeSqFt,
    rentalInflationRate: city.rentalInflationRate,
    propertyAppreciationRate: city.propertyAppreciationRate,
    propertyTaxRate: city.propertyTax,
    maintenanceCostRate: city.maintenanceCostRate,
    alternativeInvestmentReturn: 0.12,
    investmentHorizonYears: 20,
    stampDutyRate: 0.05,
    registrationFeeRate: 0.01,
    brokerageRate: 0.01,
  };
}
