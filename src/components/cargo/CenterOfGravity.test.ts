import { describe, it, expect } from 'vitest';
import { calculateZfwCg, PMDG_777F_CG, cgIsMeasured, cgSource } from './CenterOfGravity';
import { getAircraftConfig } from './AircraftData';

const config = getAircraftConfig('B77F');
const load = (main = 0, fwd = 0, aft = 0, bulk = 0) => [
  { section: 'mainDeck', weight: main }, { section: 'forwardHold', weight: fwd },
  { section: 'aftHold', weight: aft }, { section: 'bulk', weight: bulk }
].filter(u => u.weight > 0);

// Readings taken on the PMDG 777F (MSFS 2024), ZFW CG from the EFB, one decimal. Empty: 144552 kg at 22.9.
const READINGS: Array<[number, number, number, number, number]> = [
  [20000, 0, 0, 0, 24.2], [40000, 0, 0, 0, 25.2], [60000, 0, 0, 0, 26.0],
  [0, 5000, 0, 0, 17.9], [0, 10000, 0, 0, 13.3], [0, 14000, 0, 0, 9.7],
  [0, 0, 5000, 0, 27.8], [0, 0, 10000, 0, 32.5], [0, 0, 14000, 0, 35.9],
  [0, 0, 0, 1000, 24.7], [0, 0, 0, 2500, 27.3], [0, 0, 0, 2948, 28.1],
  [20000, 5000, 5000, 1000, 25.6], [40000, 10000, 10000, 2500, 28.0], [60000, 14000, 14000, 2948, 28.8]
];
// Loads predicted before they were tried in the sim; the sim matched every one (to the sim's one decimal).
const CHECKS: Array<[number, number, number, number, number]> = [
  [50000, 12000, 3000, 0, 19.0], [30000, 0, 14000, 2000, 38.2], [45000, 14000, 0, 2948, 18.8],
  [60000, 0, 14000, 0, 35.3], [10000, 0, 0, 0, 23.6]
];

describe('ZFW CG of the 777F', () => {
  it('uses the measured model', () => {
    expect(cgIsMeasured(config)).toBe(true);
    expect(cgSource(config)).toMatch(/PMDG 777F/);
    expect(config.cgModel).toBe(PMDG_777F_CG);
  });
  it('is the empty aircraft CG with no payload', () => {
    expect(calculateZfwCg([], config)).toBeCloseTo(22.9, 5);
  });
  it('reproduces the 15 readings within the sim\'s one decimal', () => {
    for (const [m, f, a, b, cg] of READINGS) {
      expect(Math.abs(calculateZfwCg(load(m, f, a, b), config) - cg), `${m}/${f}/${a}/${b}`).toBeLessThanOrEqual(0.06);
    }
  });
  it('matches the loads that were predicted before being tried in the sim', () => {
    for (const [m, f, a, b, cg] of CHECKS) {
      expect(Math.abs(calculateZfwCg(load(m, f, a, b), config) - cg), `${m}/${f}/${a}/${b}`).toBeLessThanOrEqual(0.06);
    }
  });
  it('does not depend on where in a compartment a ULD sits, only on the compartment', () => {
    const a = calculateZfwCg([{ section: 'mainDeck', weight: 3000, position: 'AL' }, { section: 'mainDeck', weight: 2000, position: 'R' }] as any, config);
    const b = calculateZfwCg([{ section: 'mainDeck', weight: 3000, position: 'R' }, { section: 'mainDeck', weight: 2000, position: 'AL' }] as any, config);
    expect(a).toBeCloseTo(b, 10);
  });
  it('moves forward when weight moves from the aft hold to the forward hold', () => {
    expect(calculateZfwCg(load(0, 8000, 0, 0), config)).toBeLessThan(calculateZfwCg(load(0, 0, 8000, 0), config));
  });
});

describe('other aircraft', () => {
  it('keep the approximation and say so', () => {
    const other = getAircraftConfig('B748');
    expect(cgIsMeasured(other)).toBe(false);
    expect(cgSource(other)).toMatch(/Approximation/);
    expect(calculateZfwCg([], other)).toBe(other.cgTarget);
  });
});

import { cgLimits } from './CenterOfGravity';
import { getAircraftConfig as cfg } from './AircraftData';

describe('ZFW CG envelope (777F)', () => {
  const c = cfg('B77F');
  it('forward limit grows with weight, aft stays at 45', () => {
    const empty = cgLimits([], c);
    const full = cgLimits([{ weight: 102000 }], c);
    expect(empty).toEqual({ forward: 14.5, aft: 45 });
    expect(full).toEqual({ forward: 17, aft: 45 });
    expect(cgLimits([{ weight: 51000 }], c).forward).toBeCloseTo(15.8, 1);
  });
  it('clamps beyond the ends', () => {
    expect(cgLimits([{ weight: 200000 }], c).forward).toBe(17);
  });
  it('falls back to the fixed range for other aircraft', () => {
    const o = cfg('B748');
    expect(cgLimits([{ weight: 1000 }], o)).toEqual(o.cgRange);
  });
});

import { fuelMoment, calculateCgWithFuel, PMDG_777F_FUEL } from './CenterOfGravity';

describe('TOW CG from a fuel table', () => {
  const base = { weight: 144552, cg: 22.9 };
  // a made-up aircraft whose fuel moves the CG linearly: 1 % MAC per 50 t at the start, nothing after 100 t
  const table = { source: 'test', points: [{ fuel: 50000, cg: 24 }, { fuel: 100000, cg: 25 }] };
  const config = { ...cfg('B77F'), fuelCg: table };

  it('has no moment without fuel and clamps beyond the last level', () => {
    expect(fuelMoment(table, base, 0)).toBe(0);
    expect(fuelMoment(table, base, 200000)).toBeCloseTo(fuelMoment(table, base, 100000), 6);
  });
  it('gives back the measured CG at a measured level with no cargo', () => {
    expect(calculateCgWithFuel([], 50000, config)).toBeCloseTo(24, 6);
    expect(calculateCgWithFuel([], 100000, config)).toBeCloseTo(25, 6);
  });
  it('interpolates the moment between levels', () => {
    const mid = fuelMoment(table, base, 75000);
    expect(mid).toBeCloseTo((fuelMoment(table, base, 50000) + fuelMoment(table, base, 100000)) / 2, 6);
  });
  it('is a weight-averaged position with cargo', () => {
    const ulds = [{ section: 'mainDeck', weight: 40000 }];
    const zfwCg = calculateZfwCg(ulds, config);
    const expected = ((144552 + 40000) * zfwCg + fuelMoment(table, base, 60000)) / (144552 + 40000 + 60000);
    expect(calculateCgWithFuel(ulds, 60000, config)).toBeCloseTo(expected, 8);
  });
  it('is null without a fuel table or for an aircraft that is not measured', () => {
    expect(calculateCgWithFuel([], 50000, { ...cfg('B77F'), fuelCg: undefined })).toBeNull();
    expect(calculateCgWithFuel([], 50000, { ...cfg('B748'), fuelCg: table })).toBeNull();
  });
});

describe('777F fuel table against the PMDG EFB', () => {
  const config = cfg('B77F');
  it('reproduces every empty-aircraft reading', () => {
    for (const p of PMDG_777F_FUEL.points) expect(calculateCgWithFuel([], p.fuel, config)).toBeCloseTo(p.cg, 1);
  });
  it('is between readings near the break where the center tank starts', () => {
    const cg = calculateCgWithFuel([], 64668, config);
    expect(cg).toBeGreaterThan(25.4);
    expect(cg).toBeLessThan(25.7);
  });
});

describe('777F TOW CG with cargo, against the PMDG EFB', () => {
  const config = cfg('B77F');
  const u = (section: string, weight: number) => ({ section, weight });
  it('40 t main deck with 60 t fuel reads 26.8', () => {
    expect(calculateCgWithFuel([u('mainDeck', 40000)], 60000, config)).toBeCloseTo(26.8, 1);
  });
  it('60 t main deck, 15 t each hold, 20 t fuel reads 26.0', () => {
    const ulds = [u('mainDeck', 60000), u('forwardHold', 15000), u('aftHold', 15000)];
    expect(Math.abs(calculateCgWithFuel(ulds, 20000, config) - 26.0)).toBeLessThan(0.1);
  });
});
