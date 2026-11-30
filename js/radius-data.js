/**
 * Corner radius data for SHS / RHS.
 *
 * HOW TO EXTEND
 * -------------
 * 1. Manufacturer-specific values for an exact size go in MANUFACTURER_RADII (they take priority
 *    over the standard rules). Every record MUST carry a real, citable source.
 * 2. Standard rules (by wall-thickness band) live in STANDARD_RULES.
 * Never add a value without a source. Unverified values must use reliability 'estimated'.
 *
 * Reliability levels:
 *   'manufacturer' – stated in a named manufacturer catalogue for that exact size
 *   'standard'     – calculation value given by the product standard
 *   'estimated'    – derived / not verified against a primary document
 *   'user'         – entered manually by the user
 */

export const RELIABILITY = {
  manufacturer: { key: 'manufacturer', level: 'high' },
  standard: { key: 'standard', level: 'high' },
  estimated: { key: 'estimated', level: 'medium' },
  user: { key: 'user', level: 'n/a' },
};

export const SOURCES = {
  EN10219: {
    id: 'EN10219',
    title: 'EN 10219-2 — Cold formed welded structural hollow sections — Part 2: Tolerances, dimensions and sectional properties',
    note:
      'Corner radii used by the standard for calculating tabulated sectional properties and masses. ' +
      'The tolerance range applies to the external corner radius of the actual product.',
    url: 'https://standards.iteh.ai/catalog/standards/cen/001afdad-322a-4801-91bd-e0b3ce5bed12/en-10219-2-1997',
  },
  EN10210: {
    id: 'EN10210',
    title: 'EN 10210-2 — Hot finished structural hollow sections — Part 2: Tolerances, dimensions and sectional properties',
    note:
      'Section properties calculated with external radius 1.5T and internal radius 1.0T, as reproduced in the ' +
      'Tata Steel / SCI "Blue Book", Table 3.1 "Corner radii for calculation of section properties, hot finished hollow sections".',
    url: 'https://tatasteeleurope.com/construction/products/tube/structural-hollow-sections/blue-book/appendix',
  },
};

/**
 * Standard rules. Ro/Ri/range are multiples of T.
 * maxT is inclusive; minT exclusive.
 * verification: what has been checked in this version (shown to the user).
 */
export const STANDARD_RULES = {
  cold: [
    {
      minT: 0, maxT: 6, ro: 2.0, ri: 1.0, rangeMin: 1.6, rangeMax: 2.4,
      label: 'T ≤ 6 mm', source: 'EN10219', reliability: 'standard',
    },
    {
      minT: 6, maxT: 10, ro: 2.5, ri: 1.5, rangeMin: 2.0, rangeMax: 3.0,
      label: '6 < T ≤ 10 mm', source: 'EN10219', reliability: 'standard',
    },
    {
      minT: 10, maxT: Infinity, ro: 3.0, ri: 2.0, rangeMin: 2.4, rangeMax: 3.6,
      label: 'T > 10 mm', source: 'EN10219', reliability: 'standard',
    },
  ],
  hot: [
    {
      // Tolerance range on the actual external radius not included in v1 (not verified).
      minT: 0, maxT: Infinity, ro: 1.5, ri: 1.0, rangeMin: null, rangeMax: null,
      label: 'all thicknesses', source: 'EN10210', reliability: 'standard',
    },
  ],
};

/**
 * Manufacturer data for exact sizes (empty in v1 — to be populated in phase 2 with cited catalogues).
 * Record shape:
 * { process: 'cold'|'hot', B: 100, H: 100, T: 5, ro: 10, ri: 5,
 *   source: { title: 'Manufacturer X catalogue 2024', page: 'p. 12', url: '...' } }
 */
export const MANUFACTURER_RADII = [];

export const PROCESSES = {
  cold: { key: 'cold', standard: 'EN 10219' },
  hot: { key: 'hot', standard: 'EN 10210' },
};

function round(v, d = 2) {
  return Math.round(v * 10 ** d) / 10 ** d;
}

/**
 * Default corner radii for a rectangular section.
 * Returns { ro, ri, rangeMin, rangeMax, ruleText, sourceId, reliability, manufacturerSource }
 */
export function defaultRadius(process, B, H, T) {
  const manu = MANUFACTURER_RADII.find(
    (r) =>
      r.process === process &&
      ((r.B === B && r.H === H) || (r.B === H && r.H === B)) &&
      r.T === T,
  );
  const rules = STANDARD_RULES[process] || STANDARD_RULES.cold;
  const rule = rules.find((r) => T > r.minT && T <= r.maxT) || rules[rules.length - 1];

  const base = {
    rangeMin: rule.rangeMin != null ? round(rule.rangeMin * T) : null,
    rangeMax: rule.rangeMax != null ? round(rule.rangeMax * T) : null,
    rangeText: rule.rangeMin != null ? `${rule.rangeMin}T – ${rule.rangeMax}T` : null,
  };

  if (manu) {
    return {
      ...base,
      ro: manu.ro,
      ri: manu.ri,
      ruleText: 'Manufacturer value for this exact size',
      sourceId: null,
      manufacturerSource: manu.source,
      reliability: 'manufacturer',
    };
  }
  return {
    ...base,
    ro: round(rule.ro * T),
    ri: round(rule.ri * T),
    ruleText: `${rule.label} → Ro = ${rule.ro}T, Ri = ${rule.ri}T`,
    sourceId: rule.source,
    manufacturerSource: null,
    reliability: rule.reliability,
  };
}
