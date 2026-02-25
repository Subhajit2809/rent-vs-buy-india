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
 * Pre-fills calculator inputs from zone data.
 * Uses median2BHKPrice as the property price and monthlyRent2BHK as the rent.
 * The 2BHK is assumed to be ~950 sq ft, so pricePerSqFt × 950 ≈ median2BHKPrice.
 */
export function getDefaultInputsForZone(
  cityId: string,
  zoneId: string
): Partial<CalculatorInputs> {
  const zone = getDataByZone(cityId, zoneId);
  if (!zone) return {};

  const sizeSqFt = Math.round(zone.median2BHKPrice / zone.pricePerSqFt);

  return {
    cityId,
    zoneId,
    propertySizeSqFt: sizeSqFt,
    propertyPrice: zone.median2BHKPrice,
    downPaymentPercent: zone.avgDownPaymentPercent,
    homeLoanRate: zone.homeLoanRate,
    loanTenureYears: 20,
    monthlyRent: zone.monthlyRent2BHK,
    rentalInflationRate: zone.rentalInflationRate,
    propertyAppreciationRate: zone.propertyAppreciationRate,
    propertyTaxRate: zone.propertyTaxRate,
    maintenanceCostRate: zone.maintenanceCostRate,
    alternativeInvestmentReturn: 0.12,
    investmentHorizonYears: 20,
    stampDutyRate: zone.stampDutyRate,
    registrationFeeRate: zone.registrationFeeRate,
    brokerageRate: 0.01,
  };
}

/**
 * Convenience wrapper: pre-fill from a resolved LocationMatch.
 */
export function getDefaultInputsForMatch(match: LocationMatch): Partial<CalculatorInputs> {
  return getDefaultInputsForZone(match.city.id, match.zone.zoneId);
}
