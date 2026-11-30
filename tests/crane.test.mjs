import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLift, validateChart, parseChartRows, STATUS } from '../js/crane.js';

// Test fixture only — NOT real crane data. Used solely to exercise the logic.
const chart = {
  id: 'test',
  manufacturer: 'TEST',
  model: 'FIXTURE',
  configuration: 'test configuration',
  source: 'unit test fixture',
  confirmed: true,
  rows: [
    { radius: 3, capacity: 10 },
    { radius: 5, capacity: 6 },
    { radius: 8, capacity: 3 },
  ],
};

test('No chart → not available', () => {
  const r = checkLift({ chart: null, loadKg: 1000, radiusM: 4 });
  assert.equal(r.status, STATUS.NOT_AVAILABLE);
  assert.equal(r.reasonKey, 'crane.na.noChart');
});

test('Unconfirmed or unsourced chart → not available', () => {
  assert.equal(checkLift({ chart: { ...chart, confirmed: false }, loadKg: 1000, radiusM: 4 }).status, STATUS.NOT_AVAILABLE);
  assert.equal(checkLift({ chart: { ...chart, source: ' ' }, loadKg: 1000, radiusM: 4 }).status, STATUS.NOT_AVAILABLE);
});

test('Exact chart point', () => {
  const r = checkLift({ chart, loadKg: 5000, radiusM: 5 });
  assert.equal(r.chartRadius, 5);
  assert.equal(r.capacityKg, 6000);
  assert.equal(r.status, STATUS.WITHIN);
});

test('Between points → next larger radius (lower capacity), no interpolation', () => {
  const r = checkLift({ chart, loadKg: 4000, radiusM: 5.1 });
  assert.equal(r.chartRadius, 8);
  assert.equal(r.capacityKg, 3000);
  assert.equal(r.status, STATUS.OVERLOAD);
});

test('Outside chart → not available', () => {
  assert.equal(checkLift({ chart, loadKg: 100, radiusM: 8.01 }).reasonKey, 'crane.na.beyondChart');
  assert.equal(checkLift({ chart, loadKg: 100, radiusM: 2 }).reasonKey, 'crane.na.belowChart');
});

test('Rigging weight is added; caution ≥ 90 %; overload > 100 %', () => {
  const c = checkLift({ chart, loadKg: 5000, riggingKg: 500, radiusM: 5 });
  assert.equal(c.totalKg, 5500);
  assert.equal(c.status, STATUS.CAUTION);
  const o = checkLift({ chart, loadKg: 5800, riggingKg: 300, radiusM: 5 });
  assert.equal(o.status, STATUS.OVERLOAD);
  const exact = checkLift({ chart, loadKg: 6000, riggingKg: 0, radiusM: 5 });
  assert.equal(exact.status, STATUS.CAUTION);
});

test('Missing load or radius → not available', () => {
  assert.equal(checkLift({ chart, loadKg: 0, radiusM: 5 }).status, STATUS.NOT_AVAILABLE);
  assert.equal(checkLift({ chart, loadKg: 100, radiusM: NaN }).status, STATUS.NOT_AVAILABLE);
});

test('Chart validation', () => {
  assert.deepEqual(validateChart(chart), []);
  assert.ok(validateChart({ ...chart, rows: [{ radius: 3, capacity: 10 }] }).includes('crane.err.rowsCount'));
  assert.ok(validateChart({ ...chart, rows: [{ radius: 5, capacity: 6 }, { radius: 3, capacity: 10 }] }).includes('crane.err.rowsOrder'));
  assert.ok(validateChart({ ...chart, rows: [{ radius: 3, capacity: 5 }, { radius: 5, capacity: 6 }] }).includes('crane.err.capacityIncreasing'));
  assert.ok(validateChart({ ...chart, model: '' }).includes('crane.err.model'));
});

test('Parse chart rows from pasted text', () => {
  const { rows, bad } = parseChartRows('radius,capacity\n3,10\n5;6\n8\t3\n# comment\nfoo');
  assert.deepEqual(rows, [{ radius: 3, capacity: 10 }, { radius: 5, capacity: 6 }, { radius: 8, capacity: 3 }]);
  assert.deepEqual(bad, ['foo']);
});
