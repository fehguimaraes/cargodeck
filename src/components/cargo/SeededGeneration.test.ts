import { describe, it, expect, vi, afterEach } from 'vitest';
import { generateCargoLoad, generateManifestNumber } from './CargoGenerator';
import { createRng, DATA_VERSION } from './Random';
import { targetPayload, aircraftPlan } from './PayloadPlanner';
import { AIRCRAFT_CONFIGS } from './AircraftData';

const SEED = `CD${DATA_VERSION}-7K3QX9AB`;
const inputs = { aircraftType: 'B77F', totalPayload: 80000, payloadUnit: 'KG' };

afterEach(() => vi.restoreAllMocks());

describe('seeded generation', () => {
  it('gives the same manifest for the same seed and inputs', () => {
    expect(generateCargoLoad({ ...inputs, seed: SEED })).toEqual(generateCargoLoad({ ...inputs, seed: SEED }));
  });

  it('gives a different manifest for a different seed', () => {
    const a = generateCargoLoad({ ...inputs, seed: SEED });
    const b = generateCargoLoad({ ...inputs, seed: `CD${DATA_VERSION}-7K3QX9AC` });
    expect(a.ulds.map(u => u.uld_id + u.cargo_description)).not.toEqual(b.ulds.map(u => u.uld_id + u.cargo_description));
  });

  it('reports the seed it used, and makes a new one when none is given', () => {
    expect(generateCargoLoad({ ...inputs, seed: SEED }).seed).toBe(SEED);
    const a = generateCargoLoad(inputs);
    const b = generateCargoLoad(inputs);
    expect(a.seed).toMatch(/^CD\d+-[0-9A-Z]{8}$/);
    expect(a.seed).not.toBe(b.seed);
  });

  it('does not use Math.random at all when a seed is given', () => {
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => { throw new Error('Math.random was used'); });
    // exercise every path: mixed freight, single commodity, real-world companies, a hazmat-heavy scenario
    expect(() => generateCargoLoad({ ...inputs, seed: SEED, useRealWorldCompanies: true })).not.toThrow();
    expect(() => generateCargoLoad({ ...inputs, seed: SEED, cargoMode: 'single', primaryCategory: 'dangerous_goods' })).not.toThrow();
    expect(() => generateCargoLoad({ ...inputs, seed: SEED, cargoMode: 'single', primaryCategory: 'live_animals' })).not.toThrow();
    expect(() => generateManifestNumber(SEED)).not.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });

  it('works for every aircraft', () => {
    for (const type of Object.keys(AIRCRAFT_CONFIGS)) {
      const config = AIRCRAFT_CONFIGS[type];
      const run = () => generateCargoLoad({ aircraftType: type, totalPayload: config.maxPayload * 0.6, payloadUnit: 'KG', seed: SEED });
      expect(run()).toEqual(run());
    }
  });

  it('keeps the manifest number stable for a seed (the date part is today)', () => {
    const day = new Date('2026-12-05T10:00:00Z');
    expect(generateManifestNumber(SEED, day)).toBe(generateManifestNumber(SEED, day));
    expect(generateManifestNumber(SEED, day)).toMatch(/^CGO-20261205-\d{4}$/);
    expect(generateManifestNumber(SEED, day)).not.toBe(generateManifestNumber(`CD${DATA_VERSION}-7K3QX9AC`, day));
  });

  it('makes the auto payload target reproducible too', () => {
    const plan = aircraftPlan(AIRCRAFT_CONFIGS['B77F'], 'KG');
    const pick = () => targetPayload(plan, 'auto', null, createRng(SEED, 'payload').next);
    expect(pick()).toBe(pick());
  });
});

// Guards the promise a seed makes. If this fails after a change that is meant to alter what the
// generator produces, bump DATA_VERSION in Random.ts and update the fingerprint below: otherwise
// seeds that people saved would silently start producing different manifests.
describe('generation fingerprint', () => {
  const fingerprint = (seed: string, route = {}) => {
    const cargo = generateCargoLoad({ ...inputs, ...route, seed });
    const text = cargo.ulds.map(u => [u.uld_id, u.position, u.weight, u.category, u.cargo_description, u.awb_number].join('|')).join('\n');
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return `${cargo.ulds.length} ULDs, ${cargo.totalWeight} kg, ${(h >>> 0).toString(16)}`;
  };

  it('is unchanged for the data version', () => {
    expect(DATA_VERSION).toBe(9);
    expect(fingerprint(`CD${DATA_VERSION}-7K3QX9AB`)).toBe('44 ULDs, 80000 kg, d8dd7082');
    expect(fingerprint(`CD${DATA_VERSION}-7K3QX9AB`, { operator: 'BOX' })).toBe('44 ULDs, 80000 kg, 44777e15');
    expect(fingerprint(`CD${DATA_VERSION}-7K3QX9AB`, { origin: 'CYHZ', destination: 'VHHH' })).toBe('36 ULDs, 80000 kg, 15b059ce');
  });
});
