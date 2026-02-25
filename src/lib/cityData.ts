import rawData from '@/data/indianMetroCities.json';
import type { CityData, ZoneData, LocationMatch, CalculatorInputs } from './types';

// ── Data access ────────────────────────────────────────────────────────────────

const _cities: CityData[] = rawData.cities as CityData[];

/**
 * Returns the list of all cities (id, name, state).
 */
export function getCities(): Pick<CityData, 'id' | 'name' | 'state'>[] {
  return _cities.map(({ id, name, state }) => ({ id, name, state }));
}

/**
 * Returns all zones for a given city id.
 * Returns an empty array if the city is not found.
 */
export function getZonesByCity(cityId: string): ZoneData[] {
  return _cities.find((c) => c.id === cityId)?.zones ?? [];
}

/**
 * Returns the data for a specific city + zone combination.
 * Returns undefined if either is not found.
 */
export function getDataByZone(cityId: string, zoneId: string): ZoneData | undefined {
  return _cities.find((c) => c.id === cityId)?.zones.find((z) => z.zoneId === zoneId);
}

/**
 * Primary lookup: finds the city + zone that contains the given pin code.
 * Pin code comparison is exact and normalised to trimmed strings.
 * Returns undefined if no match is found.
 */
export function getDataByPinCode(pinCode: string): LocationMatch | undefined {
  const normalised = pinCode.trim();
  for (const city of _cities) {
    for (const zone of city.zones) {
      if (zone.pinCodes.includes(normalised)) {
        return { city, zone };
      }
    }
  }
  return undefined;
}

// ── Calculator pre-fill ────────────────────────────────────────────────────────

/**
 * Maps zone data into the new CalculatorInputs shape.
 * Uses median2BHKPrice as homePrice and monthlyRent2BHK as rent.
 * Stochastic stddev defaults follow Indian market characteristics:
 *   - rentGrowthStdDev: 2% (rents are sticky)
 *   - homeAppreciationStdDev: 4% (real estate is lumpy)
 *   - investmentReturnStdDev: 6% (Nifty50 volatility)
 */
export function getDefaultInputsForZone(
  cityId: string,
  zoneId: string,
): Partial<CalculatorInputs> {
  const zone = getDataByZone(cityId, zoneId);
  if (!zone) return {};

  const sizeSqFt = Math.round(zone.median2BHKPrice / zone.pricePerSqFt);

  return {
    cityId,
    zoneId,
    homePrice: zone.median2BHKPrice,
    propertySizeSqFt: sizeSqFt,
    downPaymentPercent: zone.avgDownPaymentPercent,
    loanInterestRate: zone.homeLoanRate,
    loanTenureYears: 20,
    stampDutyPercent: zone.stampDutyRate,
    registrationChargePercent: zone.registrationFeeRate,
    brokeragePercent: 0.01,
    propertyTaxRate: zone.propertyTaxRate,
    maintenanceCostPercent: zone.maintenanceCostRate,
    monthlyRent: zone.monthlyRent2BHK,
    rentGrowthMean: zone.rentalInflationRate,
    rentGrowthStdDev: 0.02,
    homeAppreciationMean: zone.propertyAppreciationRate,
    homeAppreciationStdDev: 0.04,
    investmentReturnMean: 0.10,
    investmentReturnStdDev: 0.06,
    inflationRate: 0.05,
    numberOfSimulations: 1000,
    simulationYears: 10,
  };
}

/**
 * Convenience wrapper: pre-fill from a resolved LocationMatch.
 */
export function getDefaultInputsForMatch(match: LocationMatch): Partial<CalculatorInputs> {
  return getDefaultInputsForZone(match.city.id, match.zone.zoneId);
}
