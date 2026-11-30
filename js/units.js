/** Unit conversion. Internal units: mm, m, kg. */

export const DIM_UNITS = { mm: 1, in: 25.4 }; // → mm
export const LEN_UNITS = { m: 1, ft: 0.3048, mm: 0.001 }; // → m
export const WEIGHT_UNITS = { kg: 1, t: 1000, lb: 0.45359237 }; // → kg

export const toMm = (v, unit) => v * DIM_UNITS[unit];
export const fromMm = (v, unit) => v / DIM_UNITS[unit];
export const toM = (v, unit) => v * LEN_UNITS[unit];
export const fromM = (v, unit) => v / LEN_UNITS[unit];
export const toKg = (v, unit) => v * WEIGHT_UNITS[unit];
export const fromKg = (v, unit) => v / WEIGHT_UNITS[unit];

/** kg/m → lb/ft */
export const kgPerMToLbPerFt = (v) => (v / WEIGHT_UNITS.lb) * LEN_UNITS.ft;

/** Locale-aware number formatting */
export function fmt(v, decimals = 2) {
  if (!Number.isFinite(v)) return '—';
  return v.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
