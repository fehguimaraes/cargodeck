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
