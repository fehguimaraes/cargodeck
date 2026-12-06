import { describe, it, expect } from 'vitest';
import { generateCargoLoad, TARGET_TOLERANCE } from './CargoGenerator';
import { AIRCRAFT_CONFIGS, ULD_TYPES, uldVolume } from './AircraftData';
import { CARGO_CATEGORIES } from './CargoCategories';
import { requiredDensity, densityFit, densityRange, FILL, PIECE_JITTER } from './Density';
import { DATA_VERSION } from './Random';

const seed = (i: number) => `CD${DATA_VERSION}-DENS${String(1000 + i)}`;
const run = (aircraftType: string, share: number, i: number, extra = {}) =>
  generateCargoLoad({ aircraftType, totalPayload: AIRCRAFT_CONFIGS[aircraftType].maxPayload * share, payloadUnit: 'KG', seed: seed(i), ...extra });

describe('the data', () => {
  it('gives every ULD type a volume, and bulk one that follows its hold', () => {
    for (const [type, spec] of Object.entries(ULD_TYPES)) expect(spec.volume, type).toBeGreaterThan(0);
    expect(uldVolume('BULK', { maxWeight: 5000 })).toBeGreaterThan(uldVolume('BULK', { maxWeight: 2000 }));
    expect(uldVolume('BULK', { maxWeight: 99999 })).toBeLessThanOrEqual(18);
  });

  it('gives every category a sane density range', () => {
    for (const [name, cat] of Object.entries(CARGO_CATEGORIES)) {
      expect(cat.density.min, name).toBeGreaterThan(40);
      expect(cat.density.max, name).toBeGreaterThan(cat.density.min);
      expect(cat.density.max, name).toBeLessThan(700);
    }
  });

  it('keeps the ordering that matters: parcels and garments are light, seafood and machinery heavy', () => {
    const mid = (c: string) => (densityRange(c).min + densityRange(c).max) / 2;
    expect(mid('textiles')).toBeLessThan(mid('general_freight'));
    expect(mid('ecommerce')).toBeLessThan(mid('general_freight'));
    expect(mid('industrial_machinery')).toBeGreaterThan(mid('general_freight'));
    expect(mid('seafood')).toBeGreaterThan(mid('general_freight'));
  });
});

describe('weight follows volume', () => {
  it('every ULD weighs what its volume and its commodity density say', () => {
    for (let i = 0; i < 10; i++) {
      for (const u of run('B77F', 0.8, i).ulds) {
        const { min, max } = densityRange(u.category);
        // the density of a ULD is its shipment's density, give or take the piece jitter
        expect(u.density, u.uld_id).toBeGreaterThanOrEqual(Math.floor(min * (1 - PIECE_JITTER)));
        expect(u.density, u.uld_id).toBeLessThanOrEqual(Math.ceil(max * (1 + PIECE_JITTER)));
        expect(u.volume_used, u.uld_id).toBeLessThanOrEqual(u.volume + 0.05);
        // never more than the volume the build fills, at that density (rounding aside)
        expect(u.weight, u.uld_id).toBeLessThanOrEqual(u.volume * FILL.max * u.density * 1.01 + 5);
        expect(u.weight / u.density, u.uld_id).toBeCloseTo(u.volume_used, 0);
      }
    }
  });

  it('respects what the ULD and the hold can take', () => {
    for (const type of Object.keys(AIRCRAFT_CONFIGS)) {
      const config = AIRCRAFT_CONFIGS[type];
      for (let i = 0; i < 5; i++) {
        const cargo = run(type, 1, i);
        for (const u of cargo.ulds) expect(u.gross_weight, `${type} ${u.uld_id}`).toBeLessThanOrEqual(ULD_TYPES[u.uld_type].maxGross + 1);
        for (const [key, section] of Object.entries(cargo.sectionWeights as Record<string, { weight: number }>)) {
          expect(section.weight, `${type} ${key}`).toBeLessThanOrEqual(config.sections[key].maxWeight + 1);
        }
      }
    }
  });

  it('never loads more than the target, and uses each position once', () => {
    for (const type of Object.keys(AIRCRAFT_CONFIGS)) {
      for (const share of [0.4, 0.8, 1]) {
        const cargo = run(type, share, 1);
        expect(cargo.totalWeight, `${type} ${share}`).toBeLessThanOrEqual(AIRCRAFT_CONFIGS[type].maxPayload * share + 1);
        const spots = cargo.ulds.filter(u => u.position !== 'BULK').map(u => `${u.section}:${u.position}`);
        expect(new Set(spots).size).toBe(spots.length);
      }
    }
  });

  it('leaves locked positions alone', () => {
    const free = run('B77F', 0.6, 3, { occupiedPositions: ['mainDeck:1L', 'mainDeck:1R', 'mainDeck:2L', 'bulk:BULK'] });
    for (const u of free.ulds) expect(['mainDeck:1L', 'mainDeck:1R', 'mainDeck:2L', 'bulk:BULK']).not.toContain(`${u.section}:${u.position}`);
    expect(free.ulds.length).toBeGreaterThan(10);
  });
});

describe('the target', () => {
  it('is reached when the aircraft has room for it', () => {
    for (let i = 0; i < 10; i++) {
      const cargo = run('B77F', 0.5, i);
      expect(cargo.targetReached).toBe(true);
      expect(cargo.totalWeight).toBeGreaterThanOrEqual(cargo.targetWeight * TARGET_TOLERANCE);
    }
  });

  it('usually gets close to a heavy target by leaning to dense commodities', () => {
    let reached = 0;
    for (let i = 0; i < 20; i++) if (run('B77F', 0.8, i).targetReached) reached++;
    expect(reached).toBeGreaterThanOrEqual(12);
  });

  it('a heavy target is dense freight, a light one is not', () => {
    const avg = (share: number) => {
      let sum = 0;
      for (let i = 0; i < 20; i++) sum += run('B77F', share, i).averageDensity;
      return sum / 20;
    };
    expect(avg(0.9)).toBeGreaterThan(avg(0.45) * 1.2);
  });

  it('cannot be reached with light cargo: the load is volume limited, not stretched', () => {
    for (let i = 0; i < 5; i++) {
      const cargo = run('B77F', 1, i, { cargoMode: 'single', primaryCategory: 'textiles' });
      expect(cargo.targetReached).toBe(false);
      expect(cargo.totalWeight).toBeLessThan(cargo.targetWeight * 0.7);
      expect(cargo.volumeUtilization).toBeGreaterThan(70);
      // and the density stays that of garments
      expect(cargo.averageDensity).toBeLessThan(160);
    }
  });

  it('reports volume used against capacity', () => {
    const cargo = run('B77F', 0.8, 1);
    expect(cargo.volumeCapacity).toBeGreaterThan(cargo.volumeUsed);
    expect(cargo.volumeUtilization).toBe(Math.round((cargo.volumeUsed / cargo.volumeCapacity) * 100));
    expect(cargo.averageDensity).toBe(Math.round(cargo.totalWeight / cargo.volumeUsed));
  });

  it('is the same for the same seed', () => {
    expect(run('B77F', 0.8, 4)).toEqual(run('B77F', 0.8, 4));
  });
});

describe('density fit', () => {
  it('asks for more density the more is loaded per m3', () => {
    expect(requiredDensity(100000, 400)).toBeGreaterThan(requiredDensity(50000, 400));
    expect(requiredDensity(0, 400)).toBe(0);
    expect(requiredDensity(100000, 0)).toBe(0);
  });

  it('favors the commodities that fit, but never shuts the others out', () => {
    expect(densityFit('industrial_machinery', 300)).toBeGreaterThan(densityFit('textiles', 300));
    expect(densityFit('textiles', 110)).toBeGreaterThan(densityFit('industrial_machinery', 110));
    for (const c of Object.keys(CARGO_CATEGORIES)) {
      expect(densityFit(c, 450)).toBeGreaterThan(0.3);
      expect(densityFit(c, 60)).toBeGreaterThan(0.3);
    }
    expect(densityFit('textiles', 0)).toBe(1);
  });
});
