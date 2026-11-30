import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaCHS, areaRect, areaRectSharp, massPerMetre, computeSection, validateSection,
  lengthFromWeight, weightOfLength, piecesFromWeight, designation, DEFAULT_DENSITY,
  inertiaCHS, inertiaRect,
} from '../js/calc.js';
import { defaultRadius } from '../js/radius-data.js';
import { toMm, fromMm, toKg, fromKg, toM, fromM, kgPerMToLbPerFt } from '../js/units.js';

const close = (a, b, tol, msg) =>
  assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} ± ${tol}, got ${a}`);

test('CHS area formula: A = πT(D−T)', () => {
  close(areaCHS(100, 5), Math.PI * 5 * 95, 1e-9);
  // 168.3 × 6.3 → A = 3206.31 mm², 25.17 kg/m (hand calculation)
  close(areaCHS(168.3, 6.3), 3206.31, 0.01);
  close(massPerMetre(areaCHS(168.3, 6.3)), 25.17, 0.005);
});

test('Rect area reduces to sharp-corner formula when Ro = Ri = 0', () => {
  assert.equal(areaRect(100, 50, 4, 0, 0), areaRectSharp(100, 50, 4));
  assert.equal(areaRectSharp(100, 100, 5), 1900);
});

test('SHS equals RHS with B = H', () => {
  const a = computeSection({ type: 'SHS', B: 80, T: 4, Ro: 8, Ri: 4 });
  const b = computeSection({ type: 'RHS', B: 80, H: 80, T: 4, Ro: 8, Ri: 4 });
  assert.equal(a.kgPerM, b.kgPerM);
});

test('Reference check: SHS 100×100×5 cold-formed (EN 10219 Ro=2T, Ri=T) → 14.41 kg/m', () => {
  const r = defaultRadius('cold', 100, 100, 5);
  assert.equal(r.ro, 10);
  assert.equal(r.ri, 5);
  const res = computeSection({ type: 'SHS', B: 100, T: 5, Ro: r.ro, Ri: r.ri });
  close(res.area, 1900 - (4 - Math.PI) * 75, 1e-9);
  close(res.kgPerM, 14.41, 0.005);
});

test('Reference check: SHS 100×100×5 hot-finished (EN 10210 Ro=1.5T, Ri=T) → 14.70 kg/m', () => {
  const r = defaultRadius('hot', 100, 100, 5);
  assert.equal(r.ro, 7.5);
  assert.equal(r.ri, 5);
  const res = computeSection({ type: 'SHS', B: 100, T: 5, Ro: r.ro, Ri: r.ri });
  close(res.kgPerM, 14.70, 0.005);
});

test('Cold-formed radius bands (EN 10219-2 calculation values)', () => {
  assert.deepEqual([defaultRadius('cold', 100, 100, 6).ro, defaultRadius('cold', 100, 100, 6).ri], [12, 6]);
  assert.deepEqual([defaultRadius('cold', 200, 200, 8).ro, defaultRadius('cold', 200, 200, 8).ri], [20, 12]);
  assert.deepEqual([defaultRadius('cold', 200, 200, 10).ro, defaultRadius('cold', 200, 200, 10).ri], [25, 15]);
  assert.deepEqual([defaultRadius('cold', 300, 300, 12.5).ro, defaultRadius('cold', 300, 300, 12.5).ri], [37.5, 25]);
  const r = defaultRadius('cold', 100, 100, 5);
  assert.equal(r.rangeMin, 8);
  assert.equal(r.rangeMax, 12);
  assert.equal(r.reliability, 'standard');
  assert.equal(r.sourceId, 'EN10219');
});

test('Hot-finished: no unverified tolerance range is reported', () => {
  const r = defaultRadius('hot', 100, 100, 5);
  assert.equal(r.rangeMin, null);
  assert.equal(r.rangeMax, null);
  assert.equal(r.sourceId, 'EN10210');
});

test('Rounded corners reduce weight vs sharp corners; larger Ro → lighter', () => {
  const sharp = computeSection({ type: 'RHS', B: 150, H: 100, T: 6, Ro: 0, Ri: 0 }).kgPerM;
  const r12 = computeSection({ type: 'RHS', B: 150, H: 100, T: 6, Ro: 12, Ri: 6 }).kgPerM;
  const r15 = computeSection({ type: 'RHS', B: 150, H: 100, T: 6, Ro: 15, Ri: 9 }).kgPerM;
  assert.ok(sharp > r12 && r12 > r15);
});

test('Weight increases monotonically with thickness and size', () => {
  let prev = 0;
  for (const T of [2, 3, 4, 5, 6]) {
    const r = defaultRadius('cold', 100, 100, T);
    const m = computeSection({ type: 'SHS', B: 100, T, Ro: r.ro, Ri: r.ri }).kgPerM;
    assert.ok(m > prev);
    prev = m;
  }
  prev = 0;
  for (const D of [48.3, 60.3, 88.9, 114.3]) {
    const m = computeSection({ type: 'CHS', D, T: 3.2 }).kgPerM;
    assert.ok(m > prev);
    prev = m;
  }
});

test('Density is applied linearly', () => {
  const a = computeSection({ type: 'CHS', D: 100, T: 5 }, 7850).kgPerM;
  const b = computeSection({ type: 'CHS', D: 100, T: 5 }, 7850 * 2).kgPerM;
  close(b, 2 * a, 1e-12);
  assert.equal(DEFAULT_DENSITY, 7850);
});

test('Length ⇄ weight round trip', () => {
  const kgPerM = 14.41;
  const w = weightOfLength(kgPerM, 6);
  close(lengthFromWeight(kgPerM, w), 6, 1e-12);
  assert.ok(Number.isNaN(lengthFromWeight(0, 10)));
});

test('Pieces from weight: full pieces and remainder', () => {
  // 10 kg/m, 130 kg, 6 m pieces → 13 m → 2 pieces + 1 m (10 kg)
  const r = piecesFromWeight(10, 130, 6);
  assert.equal(r.fullPieces, 2);
  close(r.remainderLength, 1, 1e-9);
  close(r.remainderWeight, 10, 1e-9);
  // exact multiple must not lose a piece to floating point
  const e = piecesFromWeight(14.41, 14.41 * 6 * 3, 6);
  assert.equal(e.fullPieces, 3);
});

test('Validation catches impossible geometry', () => {
  assert.ok(validateSection({ type: 'CHS', D: 10, T: 5 }).includes('err.thicknessTooLargeCHS'));
  assert.ok(validateSection({ type: 'SHS', B: 20, T: 10, Ro: 0, Ri: 0 }).includes('err.thicknessTooLargeRect'));
  assert.ok(validateSection({ type: 'SHS', B: 40, T: 3, Ro: 25, Ri: 3 }).includes('err.roTooLarge'));
  assert.ok(validateSection({ type: 'SHS', B: 40, T: 3, Ro: 3, Ri: 6 }).includes('err.riGreaterThanRo'));
  assert.ok(validateSection({ type: 'RHS', B: 40, T: 3, Ro: 6, Ri: 3 }).includes('err.height'));
  assert.ok(validateSection({ type: 'SHS', B: 40, T: -1, Ro: 6, Ri: 3 }).includes('err.thickness'));
  assert.deepEqual(validateSection({ type: 'RHS', B: 100, H: 50, T: 4, Ro: 8, Ri: 4 }), []);
  assert.throws(() => computeSection({ type: 'CHS', D: 10, T: 6 }));
});

test('Designation text', () => {
  assert.equal(designation({ type: 'SHS', B: 100, T: 5 }), 'SHS 100 × 100 × 5 mm');
  assert.equal(designation({ type: 'RHS', B: 150, H: 100, T: 6.3 }), 'RHS 150 × 100 × 6.3 mm');
  assert.equal(designation({ type: 'CHS', D: 168.3, T: 6.3 }), 'CHS 168.3 × 6.3 mm');
});

test('Unit conversions', () => {
  close(toMm(1, 'in'), 25.4, 1e-12);
  close(fromMm(25.4, 'in'), 1, 1e-12);
  close(toKg(1, 't'), 1000, 1e-12);
  close(fromKg(0.45359237, 'lb'), 1, 1e-12);
  close(toM(1, 'ft'), 0.3048, 1e-12);
  close(fromM(toM(7, 'ft'), 'ft'), 7, 1e-12);
  close(kgPerMToLbPerFt(1.48816394), 1, 1e-6);
});

test('Moment of inertia: CHS 168.3×6.3 → 1053 cm⁴ (Ix = Iy)', () => {
  close(inertiaCHS(168.3, 6.3) / 1e4, 1053, 0.5);
  const r = computeSection({ type: 'CHS', D: 168.3, T: 6.3 });
  assert.equal(r.Ix, r.Iy);
});

test('Moment of inertia: sharp corners reduce to BH³/12 − bh³/12', () => {
  const { Ix, Iy } = inertiaRect(100, 50, 4, 0, 0);
  close(Ix, (100 * 50 ** 3 - 92 * 42 ** 3) / 12, 1e-6);
  close(Iy, (50 * 100 ** 3 - 42 * 92 ** 3) / 12, 1e-6);
});

test('Moment of inertia: SHS 100×100×5 → 271 cm⁴ cold-formed, 279 cm⁴ hot-finished', () => {
  const cold = computeSection({ type: 'SHS', B: 100, T: 5, Ro: 10, Ri: 5 });
  close(cold.Ix / 1e4, 271, 0.5);
  assert.equal(cold.Ix, cold.Iy);
  const hot = computeSection({ type: 'SHS', B: 100, T: 5, Ro: 7.5, Ri: 5 });
  close(hot.Ix / 1e4, 279, 0.5);
});

test('Moment of inertia: RHS 200(H)×100(B)×8 hot-finished → 2234 / 739 cm⁴', () => {
  const r = computeSection({ type: 'RHS', B: 100, H: 200, T: 8, Ro: 12, Ri: 8 });
  close(r.Ix / 1e4, 2234, 1);
  close(r.Iy / 1e4, 739, 1);
  // swapping B and H swaps the two axes
  const s = computeSection({ type: 'RHS', B: 200, H: 100, T: 8, Ro: 12, Ri: 8 });
  close(s.Ix, r.Iy, 1e-6);
  close(s.Iy, r.Ix, 1e-6);
});
