'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { MapPin, Search, CheckCircle, ChevronDown, X } from 'lucide-react';
import { getCities, getZonesByCity, getDataByPinCode } from '@/lib/cityData';
import type { LocationMatch } from '@/lib/types';

interface CitySelectorProps {
  onSelect: (match: LocationMatch) => void;
  currentCityId?: string;
  currentZoneId?: string;
}

type PinStatus = 'idle' | 'found' | 'not_found' | 'invalid';

/** Indian PIN codes: exactly 6 digits, first digit 1-9 */
function validatePinFormat(pin: string): boolean {
  return /^[1-9]\d{5}$/.test(pin);
}

export default function CitySelector({
  onSelect,
  currentCityId = '',
  currentZoneId = '',
}: CitySelectorProps) {
  const [pinCode, setPinCode] = useState('');
  const [pinStatus, setPinStatus] = useState<PinStatus>('idle');
  const [pinMatch, setPinMatch] = useState<LocationMatch | null>(null);

  const [dropdownCity, setDropdownCity] = useState(currentCityId);
  const [dropdownZone, setDropdownZone] = useState(currentZoneId);

  const pinRef = useRef<HTMLInputElement>(null);
  // Keep a ref to onSelect so handlePinChange stays stable without capturing onSelect
  const onSelectRef = useRef(onSelect);
  useEffect(() => { onSelectRef.current = onSelect; });

  const cities = getCities();
  const cityNames = cities.map((c) => c.name).join(', ');

  // ── Pin code search (auto-detect on 6 digits) ─────────────────────────────

  const handlePinChange = useCallback(
    (raw: string) => {
      const val = raw.replace(/\D/g, '').slice(0, 6);
      setPinCode(val);

      if (val.length < 6) {
        setPinStatus('idle');
        setPinMatch(null);
        return;
      }

      // Validate format (first digit 1-9)
      if (!validatePinFormat(val)) {
        setPinStatus('invalid');
        setPinMatch(null);
        return;
      }

      const match = getDataByPinCode(val);
      if (match) {
        setPinStatus('found');
        setPinMatch(match);
        setDropdownCity(match.city.id);
        setDropdownZone(match.zone.zoneId);
        onSelectRef.current(match);
      } else {
        setPinStatus('not_found');
        setPinMatch(null);
      }
    },
    [],
  );

  const handlePinClear = useCallback(() => {
    setPinCode('');
    setPinStatus('idle');
    setPinMatch(null);
    pinRef.current?.focus();
  }, []);

  // ── Dropdown fallback ──────────────────────────────────────────────────────

  const handleDropdownCityChange = useCallback((cityId: string) => {
    setDropdownCity(cityId);
    setDropdownZone('');
    setPinCode('');
    setPinStatus('idle');
    setPinMatch(null);
  }, []);

  const handleDropdownZoneChange = useCallback(
    (zoneId: string) => {
      setDropdownZone(zoneId);
      setPinCode('');
      setPinStatus('idle');
      setPinMatch(null);

      if (!dropdownCity || !zoneId) return;
      const city = cities.find((c) => c.id === dropdownCity);
      if (!city) return;
      const zones = getZonesByCity(dropdownCity);
      const zone = zones.find((z) => z.zoneId === zoneId);
      if (zone) {
        onSelect({ city: { ...city, zones }, zone });
      }
    },
    [dropdownCity, cities, onSelect],
  );

  const zones = dropdownCity ? getZonesByCity(dropdownCity) : [];

  // ── Resolved badge ─────────────────────────────────────────────────────────

  const resolvedLabel =
    currentZoneId && currentCityId
      ? (() => {
          const z = getZonesByCity(currentCityId).find((z) => z.zoneId === currentZoneId);
          const c = cities.find((c) => c.id === currentCityId);
          return z && c ? `${z.zoneName}, ${c.name}` : null;
        })()
      : null;

  // ── Error/status states ────────────────────────────────────────────────────

  const isError = pinStatus === 'not_found' || pinStatus === 'invalid';
  const showClearButton = pinCode.length > 0 && (pinStatus === 'idle' || isError);

  return (
    <div className="flex flex-col gap-3">
      {/* Active location badge */}
      {resolvedLabel && (
        <div className="flex items-center gap-2 rounded-lg bg-indigo-50 border border-indigo-100 px-3 py-2">
          <MapPin size={14} className="text-indigo-500 shrink-0" />
          <span className="text-sm font-medium text-indigo-700 truncate flex-1">
            {resolvedLabel}
          </span>
        </div>
      )}

      {/* Primary: PIN code */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-gray-500">Enter PIN Code</label>
        <div className="relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            ref={pinRef}
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="e.g. 560066"
            value={pinCode}
            onChange={(e) => handlePinChange(e.target.value)}
            aria-invalid={isError}
            aria-describedby={isError ? 'pin-error' : undefined}
            className={[
              'w-full rounded-lg border pl-9 pr-9 py-2.5 text-sm font-medium',
              'focus:outline-none focus:ring-2 transition-colors',
              pinStatus === 'found'
                ? 'border-emerald-300 focus:ring-emerald-100 bg-emerald-50/50 text-emerald-800'
                : isError
                  ? 'border-rose-300 focus:ring-rose-100 bg-rose-50/50 text-rose-800'
                  : 'border-gray-200 focus:ring-indigo-100 focus:border-indigo-400 text-gray-800',
            ].join(' ')}
          />
          {/* Right icon: clear button or status icon */}
          {showClearButton && (
            <button
              type="button"
              onClick={handlePinClear}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors"
              aria-label="Clear PIN code"
            >
              <X size={14} />
            </button>
          )}
          {pinStatus === 'found' && (
            <CheckCircle
              size={15}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500"
            />
          )}
        </div>

        {/* Inline feedback */}
        {pinStatus === 'found' && pinMatch && (
          <p className="text-xs text-emerald-600 font-medium leading-tight">
            {pinMatch.zone.zoneName}, {pinMatch.city.name}
          </p>
        )}
        {pinStatus === 'invalid' && (
          <p id="pin-error" className="text-xs text-rose-500 leading-tight" role="alert">
            Invalid PIN code format. Indian PIN codes are 6 digits starting with 1-9.
          </p>
        )}
        {pinStatus === 'not_found' && (
          <div id="pin-error" className="flex flex-col gap-1" role="alert">
            <p className="text-xs text-rose-500 leading-tight">
              This PIN code isn&apos;t in our dataset.
            </p>
            <p className="text-[11px] text-gray-400 leading-tight">
              We cover select zones in {cityNames}. Use the dropdowns below to pick
              the nearest neighbourhood, or adjust the auto-filled values manually.
            </p>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-gray-100" />
        <span className="text-[10px] uppercase tracking-widest text-gray-300 font-semibold">
          or
        </span>
        <div className="flex-1 h-px bg-gray-100" />
      </div>

      {/* Fallback: city + zone cascade */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="relative">
          <select
            value={dropdownCity}
            onChange={(e) => handleDropdownCityChange(e.target.value)}
            className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 pr-8 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">City</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
        </div>

        <div className="relative">
          <select
            value={dropdownZone}
            disabled={!dropdownCity}
            onChange={(e) => handleDropdownZoneChange(e.target.value)}
            className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 pr-8 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            <option value="">Zone</option>
            {zones.map((z) => (
              <option key={z.zoneId} value={z.zoneId}>
                {z.zoneName}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
        </div>
      </div>
    </div>
  );
}
