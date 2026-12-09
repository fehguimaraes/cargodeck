import { describe, it, expect, vi, afterEach } from 'vitest';
import { generateCargoLoad, generateManifestNumber } from './CargoGenerator';
import { createRng, DATA_VERSION } from './Random';
import { targetPayload, aircraftPlan } from './PayloadPlanner';
import { AIRCRAFT_CONFIGS } from './AircraftData';
import { FROZEN_COMMODITIES } from './Refrigeration';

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
    expect(DATA_VERSION).toBe(10);
    expect(fingerprint(`CD${DATA_VERSION}-7K3QX9AB`)).toBe('39 ULDs, 80000 kg, 60b074f');
    expect(fingerprint(`CD${DATA_VERSION}-7K3QX9AB`, { operator: 'BOX' })).toBe('40 ULDs, 79958 kg, f58cfb12');
    expect(fingerprint(`CD${DATA_VERSION}-7K3QX9AB`, { origin: 'CYHZ', destination: 'VHHH' })).toBe('42 ULDs, 80000 kg, df73c1e6');
  });
});

describe('generator realism', () => {
  const loads = Array.from({ length: 80 }, (_, i) =>
    generateCargoLoad({ ...inputs, operator: 'GTI', seed: `CD${DATA_VERSION}-REAL${String(i).padStart(4, '0')}` }));
  const all = loads.flatMap(l => l.ulds);

  it('uses real ULD type codes and no ULD id for bulk', () => {
    for (const u of all) {
      if (u.section === 'bulk') expect(u.uld_id).toBe('BULK');
      else expect(u.uld_id, u.uld_id).toMatch(/^(PMC|PAG|PLA|PGA|AMJ|P1P|AKE|AKH|AAA|RAP|RKN|DQF|AKC|DPE)\d{4,5}[A-Z0-9]{2}$/);
    }
  });
  it('puts dry ice only with frozen goods, never with chilled ones', () => {
    for (const u of all) {
      const ice = (u.dg_items || []).some(d => d.un === 'UN1845');
      if (ice) expect(FROZEN_COMMODITIES, u.cargo_description).toContain(u.cargo_description);
      if (u.temp_controlled && !FROZEN_COMMODITIES.includes(u.cargo_description)) expect(ice, u.cargo_description).toBe(false);
    }
  });
  it('rides frozen seafood mostly on dry ice, not in active units', () => {
    const frozen = all.filter(u => FROZEN_COMMODITIES.includes(u.cargo_description));
    const active = frozen.filter(u => u.active_cooling).length;
    const iced = frozen.filter(u => (u.dg_items || []).some(d => d.un === 'UN1845')).length;
    expect(frozen.length).toBeGreaterThan(10);
    expect(iced).toBeGreaterThan(active * 2);
    for (const u of frozen) expect(((u.dg_items || []).some(d => d.un === 'UN1845') ? 1 : 0) + (u.active_cooling ? 1 : 0)).toBe(1);
  });
  it('gives most waybills the operator\'s own prefix', () => {
    const own = all.filter(u => u.awb_number.startsWith('369-')).length;
    expect(own / all.length).toBeGreaterThan(0.4);
  });
});
