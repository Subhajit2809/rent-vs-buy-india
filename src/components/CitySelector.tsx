'use client';

import { useState, useCallback, useEffect } from 'react';
import { MapPin, Search, CheckCircle, AlertCircle, ChevronDown } from 'lucide-react';
import { getCities, getZonesByCity, getDataByPinCode } from '@/lib/cityData';
import type { LocationMatch } from '@/lib/types';

interface CitySelectorProps {
  onSelect: (match: LocationMatch) => void;
  currentCityId?: string;
  currentZoneId?: string;
}

type PinStatus = 'idle' | 'found' | 'not_found';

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

  const cities = getCities();

  // ── Pin code search ──────────────────────────────────────────────────────────

  const handlePinChange = useCallback((raw: string) => {
    const val = raw.replace(/\D/g, '').slice(0, 6);
    setPinCode(val);

    if (val.length < 6) {
      setPinStatus('idle');
      setPinMatch(null);
      return;
    }

    const match = getDataByPinCode(val);
    if (match) {
      setPinStatus('found');
      setPinMatch(match);
      // Keep dropdowns in sync with what the pin resolved to
      setDropdownCity(match.city.id);
      setDropdownZone(match.zone.zoneId);
    } else {
      setPinStatus('not_found');
      setPinMatch(null);
    }
  }, []);

  // Auto-apply when pin code resolves (no button needed)
  useEffect(() => {
    if (pinMatch) {
      onSelect(pinMatch);
    }
  }, [pinMatch, onSelect]);

  // ── Dropdown fallback ────────────────────────────────────────────────────────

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
    [dropdownCity, cities, onSelect]
  );

  const zones = dropdownCity ? getZonesByCity(dropdownCity) : [];

  // ── Resolved location badge ──────────────────────────────────────────────────

  const resolvedLabel =
    currentZoneId && currentCityId
      ? (() => {
          const z = getZonesByCity(currentCityId).find((z) => z.zoneId === currentZoneId);
          const c = cities.find((c) => c.id === currentCityId);
          return z && c ? `${z.zoneName}, ${c.name}` : null;
        })()
      : null;

  return (
    <div className="flex flex-col gap-4">
      {/* ── Active location badge ── */}
      {resolvedLabel && (
        <div className="flex items-center gap-2 rounded-lg bg-indigo-50 border border-indigo-100 px-3 py-2">
          <MapPin size={13} className="text-indigo-500 shrink-0" />
          <span className="text-xs font-medium text-indigo-700 truncate">{resolvedLabel}</span>
        </div>
      )}

      {/* ── Primary: pin code ── */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold uppercase tracking-widest text-gray-400">
          Search by PIN Code
        </label>
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="e.g. 560066"
            value={pinCode}
            onChange={(e) => handlePinChange(e.target.value)}
            className={[
              'w-full rounded-lg border pl-8 pr-9 py-2 text-sm text-gray-800',
              'focus:outline-none focus:ring-2 transition',
              pinStatus === 'found'
                ? 'border-emerald-400 focus:ring-emerald-100 bg-emerald-50'
                : pinStatus === 'not_found'
                  ? 'border-rose-400 focus:ring-rose-100 bg-rose-50'
                  : 'border-gray-200 focus:ring-indigo-100 focus:border-indigo-400',
            ].join(' ')}
          />
          {pinStatus === 'found' && (
            <CheckCircle
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500"
            />
          )}
          {pinStatus === 'not_found' && (
            <AlertCircle
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-rose-400"
            />
          )}
        </div>

        {/* Inline feedback */}
        {pinStatus === 'found' && pinMatch && (
          <p className="text-xs text-emerald-600 font-medium">
            {pinMatch.zone.zoneName}, {pinMatch.city.name} — data loaded
          </p>
        )}
        {pinStatus === 'not_found' && (
          <p className="text-xs text-rose-500">PIN not in our dataset — use the dropdowns below.</p>
        )}
      </div>

      {/* ── Divider ── */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-gray-100" />
        <span className="text-xs text-gray-400 font-medium">or select manually</span>
        <div className="flex-1 h-px bg-gray-100" />
      </div>

      {/* ── Fallback: city → zone cascade ── */}
      <div className="flex flex-col gap-2">
        <div className="relative">
          <select
            value={dropdownCity}
            onChange={(e) => handleDropdownCityChange(e.target.value)}
            className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 py-2 pr-8 text-sm text-gray-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">— City —</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
        </div>

        {dropdownCity && (
          <div className="relative">
            <select
              value={dropdownZone}
              onChange={(e) => handleDropdownZoneChange(e.target.value)}
              className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 py-2 pr-8 text-sm text-gray-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">— Zone / Neighbourhood —</option>
              {zones.map((z) => (
                <option key={z.zoneId} value={z.zoneId}>
                  {z.zoneName}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
          </div>
        )}
      </div>
    </div>
  );
}
