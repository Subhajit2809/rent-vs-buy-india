// ─────────────────────────────────────────────────────────────────────────────
// Shared Indian Rupee formatting utilities
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Formats a number in the Indian lakh/crore system with ₹ symbol.
 * Examples: 85,00,000 → ₹85.00 L · 1,20,00,000 → ₹1.20 Cr
 */
export function formatINR(value: number): string {
  if (value === 0) return '₹0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/**
 * Compact INR for chart axes — no ₹ symbol, shorter decimals.
 * Examples: 85,00,000 → 85L · 1,20,00,000 → 1.2Cr
 */
export function formatINRAxis(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}${(abs / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${sign}${(abs / 1e5).toFixed(0)}L`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(0)}K`;
  return `${sign}${abs.toFixed(0)}`;
}

/**
 * Formats for input display — raw number with Indian grouping (no ₹).
 * Example: 8500000 → 85,00,000
 */
export function formatINRInput(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/**
 * Parses an Indian-formatted string (with commas or ₹) back to a number.
 */
export function parseINRInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}
