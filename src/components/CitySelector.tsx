'use client';

import { MapPin } from 'lucide-react';
import { cities } from '@/lib/cityData';

interface CitySelectorProps {
  value: string;
  onChange: (cityId: string) => void;
}

export default function CitySelector({ value, onChange }: CitySelectorProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
        <MapPin size={14} className="text-indigo-500" />
        City
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
      >
        <option value="">— Select a city —</option>
        {cities.map((city) => (
          <option key={city.id} value={city.id}>
            {city.name}, {city.state}
          </option>
        ))}
      </select>
    </div>
  );
}
