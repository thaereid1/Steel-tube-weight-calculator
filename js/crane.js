/**
 * Crane load-chart check.
 *
 * SAFETY POLICY
 *  - The application ships NO load charts. All charts are entered by the user from the
 *    crane manufacturer's official load chart, with a mandatory source reference.
 *  - If no valid chart exists, or the working radius is outside the chart, the result is
 *    "not available" and no approval of any kind is given.
 *  - Between two chart radii the NEXT LARGER radius (lower capacity) is used. No interpolation.
 *  - Wording is "within entered chart capacity", never "safe to lift".
 *
 * Chart shape (radius in metres, capacity in tonnes):
 * { id, manufacturer, model, configuration, source, confirmed: true,
 *   rows: [{ radius: 3, capacity: 50 }, ...] }
 */

export const STATUS = {
  NOT_AVAILABLE: 'not_available',
  WITHIN: 'within',
  CAUTION: 'caution', // within capacity but ≥ 90 % utilisation
  OVERLOAD: 'overload',
};

export const CAUTION_THRESHOLD = 0.9;

const num = (v) => typeof v === 'number' && Number.isFinite(v);

/** Validate a chart. Returns array of error keys (empty = valid). */
export function validateChart(chart) {
  const errors = [];
  if (!chart || typeof chart !== 'object') return ['crane.err.chart'];
  if (!String(chart.manufacturer || '').trim()) errors.push('crane.err.manufacturer');
  if (!String(chart.model || '').trim()) errors.push('crane.err.model');
  if (!String(chart.configuration || '').trim()) errors.push('crane.err.configuration');
  if (!String(chart.source || '').trim()) errors.push('crane.err.source');
  if (chart.confirmed !== true) errors.push('crane.err.confirmed');

  const rows = Array.isArray(chart.rows) ? chart.rows : [];
  if (rows.length < 2) {
    errors.push('crane.err.rowsCount');
    return errors;
  }
  for (const r of rows) {
    if (!num(r.radius) || r.radius <= 0 || !num(r.capacity) || r.capacity <= 0) {
      errors.push('crane.err.rowValue');
      return errors;
    }
  }
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].radius <= rows[i - 1].radius) {
      errors.push('crane.err.rowsOrder');
      break;
    }
  }
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].capacity > rows[i - 1].capacity) {
      errors.push('crane.err.capacityIncreasing');
      break;
    }
  }
  return errors;
}

/**
 * Check a lift.
 * input: { chart, loadKg, riggingKg, radiusM }
 * returns { status, reasonKey, totalKg, capacityKg, chartRadius, utilisation }
 */
export function checkLift({ chart, loadKg, riggingKg = 0, radiusM }) {
  const na = (reasonKey) => ({
    status: STATUS.NOT_AVAILABLE,
    reasonKey,
    totalKg: NaN,
    capacityKg: NaN,
    chartRadius: NaN,
    utilisation: NaN,
  });

  if (!chart) return na('crane.na.noChart');
  if (validateChart(chart).length) return na('crane.na.invalidChart');
  if (!num(loadKg) || loadKg <= 0) return na('crane.na.noLoad');
  if (!num(riggingKg) || riggingKg < 0) return na('crane.na.badRigging');
  if (!num(radiusM) || radiusM <= 0) return na('crane.na.noRadius');

  const rows = chart.rows;
  const minR = rows[0].radius;
  const maxR = rows[rows.length - 1].radius;
  if (radiusM < minR) return na('crane.na.belowChart');
  if (radiusM > maxR) return na('crane.na.beyondChart');

  // conservative: first chart radius ≥ requested radius
  const row = rows.find((r) => r.radius >= radiusM - 1e-9);
  const capacityKg = row.capacity * 1000;
  const totalKg = loadKg + riggingKg;
  const utilisation = totalKg / capacityKg;

  let status = STATUS.WITHIN;
  if (utilisation > 1 + 1e-12) status = STATUS.OVERLOAD;
  else if (utilisation >= CAUTION_THRESHOLD) status = STATUS.CAUTION;

  return {
    status,
    reasonKey: null,
    totalKg,
    capacityKg,
    chartRadius: row.radius,
    utilisation,
  };
}

/** Parse "radius,capacity" lines (comma, semicolon, tab or space separated). */
export function parseChartRows(text) {
  const rows = [];
  const bad = [];
  String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .forEach((line, i) => {
      const parts = line.split(/[,;\t ]+/).filter(Boolean);
      const radius = Number(parts[0]);
      const capacity = Number(parts[1]);
      if (parts.length < 2 || !Number.isFinite(radius) || !Number.isFinite(capacity)) {
        // allow a header row like "radius,capacity"
        if (!(i === 0 && /[a-z]/i.test(line))) bad.push(line);
        return;
      }
      rows.push({ radius, capacity });
    });
  return { rows, bad };
}
