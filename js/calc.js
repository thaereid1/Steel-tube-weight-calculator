/**
 * Core geometry & weight calculations for steel hollow sections.
 * Pure functions, no DOM access — importable from the browser and from Node tests.
 *
 * Units (internal, always): millimetres (mm), metres (m), kilograms (kg), kg/m³.
 *
 * Notation
 *   D  outside diameter (CHS)
 *   B  width, H height (SHS: B = H)
 *   T  wall thickness
 *   Ro outer (external) corner radius
 *   Ri inner (internal) corner radius
 *   ρ  density
 */

export const DEFAULT_DENSITY = 7850; // kg/m³ — carbon steel, value used for tabulated masses in EN 10210-2 / EN 10219-2

export const SECTION_TYPES = ['CHS', 'SHS', 'RHS'];

/** Cross-sectional area of a Circular Hollow Section: A = π·T·(D − T)  [mm²] */
export function areaCHS(D, T) {
  return Math.PI * T * (D - T);
}

/**
 * Cross-sectional area of a square / rectangular hollow section with rounded corners [mm²]
 *
 *   A = 2T(B + H − 2T) − (4 − π)(Ro² − Ri²)
 *
 * The first term is the sharp-cornered tube; the second term removes, at the four corners,
 * the difference between a square corner and a quarter-circle corner for the outer profile
 * and adds it back for the inner profile.
 * With Ro = Ri = 0 the formula reduces to the sharp-corner area.
 */
export function areaRect(B, H, T, Ro, Ri) {
  return 2 * T * (B + H - 2 * T) - (4 - Math.PI) * (Ro * Ro - Ri * Ri);
}

/** Sharp-corner area (for comparison only) */
export function areaRectSharp(B, H, T) {
  return 2 * T * (B + H - 2 * T);
}

/** Second moment of area of a CHS about any diameter: I = π/64 · (D⁴ − (D − 2T)⁴)  [mm⁴] */
export function inertiaCHS(D, T) {
  const d = D - 2 * T;
  return (Math.PI / 64) * (D ** 4 - d ** 4);
}

/**
 * Second moment of area [mm⁴] of a SOLID rectangle b × h with four corners rounded to radius r,
 * about the centroidal axis parallel to b (i.e. h is the depth in the bending plane).
 *
 * Each corner removes a "spandrel" (square r×r minus a quarter circle). With the arc centre at
 * distance c = h/2 − r from the axis, the spandrel has, about the horizontal line through the arc centre:
 *   area a = (1 − π/4) r²,  first moment q = r³/6,  second moment i₀ = (1/3 − π/16) r⁴
 * so about the section axis: I_corner = a·c² + 2·q·c + i₀  (four corners, by symmetry).
 */
export function inertiaRoundedRectSolid(b, h, r) {
  if (!(b > 0) || !(h > 0)) return 0;
  const c = h / 2 - r;
  const corner = (1 - Math.PI / 4) * r * r * c * c + (r ** 3 / 3) * c + (1 / 3 - Math.PI / 16) * r ** 4;
  return (b * h ** 3) / 12 - 4 * corner;
}

/**
 * Second moments of area of a SHS/RHS with rounded corners [mm⁴].
 *   Ix — about the axis parallel to B (major axis when H > B is the depth): uses H as depth
 *   Iy — about the axis parallel to H: uses B as depth
 * Hollow = outer rounded rectangle (Ro) − inner rounded rectangle (Ri).
 */
export function inertiaRect(B, H, T, Ro, Ri) {
  const bi = B - 2 * T;
  const hi = H - 2 * T;
  return {
    Ix: inertiaRoundedRectSolid(B, H, Ro) - inertiaRoundedRectSolid(bi, hi, Ri),
    Iy: inertiaRoundedRectSolid(H, B, Ro) - inertiaRoundedRectSolid(hi, bi, Ri),
  };
}

/** Mass per metre [kg/m] from area [mm²] and density [kg/m³]: m = A · ρ · 10⁻⁶ */
export function massPerMetre(areaMm2, density = DEFAULT_DENSITY) {
  return areaMm2 * density * 1e-6;
}

/** Weight of a length [kg] */
export function weightOfLength(kgPerM, lengthM) {
  return kgPerM * lengthM;
}

/** Length [m] that weighs a given weight [kg] */
export function lengthFromWeight(kgPerM, weightKg) {
  if (!(kgPerM > 0)) return NaN;
  return weightKg / kgPerM;
}

/**
 * Number of full pieces of a given piece length contained in a total weight.
 * Returns { totalLength, fullPieces, remainderLength, remainderWeight }.
 */
export function piecesFromWeight(kgPerM, weightKg, pieceLengthM) {
  const totalLength = lengthFromWeight(kgPerM, weightKg);
  if (!(pieceLengthM > 0) || !Number.isFinite(totalLength)) {
    return { totalLength, fullPieces: NaN, remainderLength: NaN, remainderWeight: NaN };
  }
  // small epsilon avoids 5.9999999 → 5 due to floating point
  const fullPieces = Math.floor(totalLength / pieceLengthM + 1e-9);
  const remainderLength = Math.max(0, totalLength - fullPieces * pieceLengthM);
  return {
    totalLength,
    fullPieces,
    remainderLength,
    remainderWeight: remainderLength * kgPerM,
  };
}

const isPos = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/**
 * Validate section geometry. Returns an array of error keys (empty = valid).
 * spec: { type, D, B, H, T, Ro, Ri }
 */
export function validateSection(spec) {
  const errors = [];
  const { type, T } = spec;
  if (!SECTION_TYPES.includes(type)) errors.push('err.type');
  if (!isPos(T)) errors.push('err.thickness');

  if (type === 'CHS') {
    if (!isPos(spec.D)) errors.push('err.diameter');
    else if (isPos(T) && 2 * T >= spec.D) errors.push('err.thicknessTooLargeCHS');
    return errors;
  }

  const B = spec.B;
  const H = type === 'SHS' ? spec.B : spec.H;
  if (!isPos(B)) errors.push('err.width');
  if (type === 'RHS' && !isPos(H)) errors.push('err.height');
  if (errors.length) return errors;

  if (2 * T >= Math.min(B, H)) errors.push('err.thicknessTooLargeRect');

  const { Ro, Ri } = spec;
  if (!(typeof Ro === 'number' && Number.isFinite(Ro) && Ro >= 0)) errors.push('err.ro');
  if (!(typeof Ri === 'number' && Number.isFinite(Ri) && Ri >= 0)) errors.push('err.ri');
  if (errors.length) return errors;

  if (Ro > Math.min(B, H) / 2) errors.push('err.roTooLarge');
  if (Ri > Ro) errors.push('err.riGreaterThanRo');
  // inner radius cannot exceed half of the inner opening
  if (Ri > (Math.min(B, H) - 2 * T) / 2) errors.push('err.riTooLarge');
  return errors;
}

/**
 * Compute area and mass per metre for a section spec.
 * Returns { area, areaSharp (rect only), kgPerM, Ix, Iy [mm⁴] } or throws if invalid.
 */
export function computeSection(spec, density = DEFAULT_DENSITY) {
  const errors = validateSection(spec);
  if (errors.length) {
    const e = new Error('Invalid section: ' + errors.join(', '));
    e.errors = errors;
    throw e;
  }
  if (!isPos(density)) {
    const e = new Error('Invalid density');
    e.errors = ['err.density'];
    throw e;
  }
  if (spec.type === 'CHS') {
    const area = areaCHS(spec.D, spec.T);
    const I = inertiaCHS(spec.D, spec.T);
    return { area, areaSharp: null, kgPerM: massPerMetre(area, density), Ix: I, Iy: I };
  }
  const H = spec.type === 'SHS' ? spec.B : spec.H;
  const area = areaRect(spec.B, H, spec.T, spec.Ro, spec.Ri);
  const areaSharp = areaRectSharp(spec.B, H, spec.T);
  const { Ix, Iy } = inertiaRect(spec.B, H, spec.T, spec.Ro, spec.Ri);
  return { area, areaSharp, kgPerM: massPerMetre(area, density), Ix, Iy };
}

/** Human-readable profile designation, e.g. "SHS 100 × 100 × 5 mm" */
export function designation(spec) {
  const f = (n) => (Number.isFinite(n) ? +n.toFixed(2) : '?');
  if (spec.type === 'CHS') return `CHS ${f(spec.D)} × ${f(spec.T)} mm`;
  const H = spec.type === 'SHS' ? spec.B : spec.H;
  return `${spec.type} ${f(spec.B)} × ${f(H)} × ${f(spec.T)} mm`;
}
