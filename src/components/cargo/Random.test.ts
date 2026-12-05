import { describe, it, expect } from 'vitest';
import { createRng, newSeed, parseSeed, DATA_VERSION } from './Random';

const take = (rng, n) => Array.from({ length: n }, () => rng.next());

describe('createRng', () => {
  it('repeats the same sequence for the same seed', () => {
    expect(take(createRng('CD1-AAAAAAAA'), 20)).toEqual(take(createRng('CD1-AAAAAAAA'), 20));
  });

  it('gives different sequences for different seeds', () => {
    expect(take(createRng('CD1-AAAAAAAA'), 5)).not.toEqual(take(createRng('CD1-AAAAAAAB'), 5));
  });

  it('keeps streams of one seed independent', () => {
    const a = createRng('CD1-AAAAAAAA', 'cargo');
    const b = createRng('CD1-AAAAAAAA', 'payload');
    expect(take(a, 5)).not.toEqual(take(b, 5));
    // drawing from one stream does not move another
    const untouched = take(createRng('CD1-AAAAAAAA', 'payload'), 5);
    take(createRng('CD1-AAAAAAAA', 'cargo'), 100);
    expect(take(createRng('CD1-AAAAAAAA', 'payload'), 5)).toEqual(untouched);
  });

  it('stays within [0, 1) and looks uniform', () => {
    const values = take(createRng('CD1-UNIFORM0'), 20000);
    expect(values.every(v => v >= 0 && v < 1)).toBe(true);
    const buckets = new Array(10).fill(0);
    values.forEach(v => buckets[Math.floor(v * 10)]++);
    buckets.forEach(count => expect(count).toBeGreaterThan(1700)); // expected 2000 each
    buckets.forEach(count => expect(count).toBeLessThan(2300));
  });

  it('int stays in range and reaches every value', () => {
    const rng = createRng('CD1-INTS0000');
    const seen = new Set();
    for (let i = 0; i < 500; i++) {
      const n = rng.int(6);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(6);
      seen.add(n);
    }
    expect(seen.size).toBe(6);
  });

  it('shuffle is a permutation, deterministic, and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const copy = [...input];
    const shuffled = createRng('CD1-SHUFFLE0').shuffle(input);
    expect([...shuffled].sort()).toEqual(copy);
    expect(input).toEqual(copy);
    expect(shuffled).toEqual(createRng('CD1-SHUFFLE0').shuffle(input));
    expect(shuffled).not.toEqual(copy);
  });

  it('weighted follows the weights and never picks a zero weight', () => {
    const rng = createRng('CD1-WEIGHTS0');
    const counts = { a: 0, b: 0, c: 0 };
    const items = ['a', 'b', 'c'];
    const w = { a: 1, b: 3, c: 0 };
    for (let i = 0; i < 8000; i++) counts[rng.weighted(items, k => w[k])]++;
    expect(counts.c).toBe(0);
    expect(counts.b / counts.a).toBeGreaterThan(2.6);
    expect(counts.b / counts.a).toBeLessThan(3.4);
  });

  it('weighted falls back to uniform when every weight is zero or invalid', () => {
    const rng = createRng('CD1-ZEROES00');
    const seen = new Set();
    for (let i = 0; i < 200; i++) seen.add(rng.weighted(['x', 'y'], () => 0));
    expect(seen.size).toBe(2);
    expect(() => rng.weighted(['x', 'y'], () => NaN)).not.toThrow();
  });
});

describe('seed codes', () => {
  it('makes well formed, distinct seeds with the current data version', () => {
    const seeds = new Set(Array.from({ length: 200 }, () => newSeed()));
    expect(seeds.size).toBe(200);
    for (const seed of seeds) {
      expect(seed).toMatch(new RegExp(`^CD${DATA_VERSION}-[0-9A-HJKMNP-TV-Z]{8}$`));
      expect(parseSeed(seed)).toMatchObject({ valid: true, seed, version: DATA_VERSION, versionMismatch: false });
    }
  });

  it('accepts what a person would paste or type', () => {
    expect(parseSeed('  cd1-7k3qx9ab ').seed).toBe('CD1-7K3QX9AB');
    expect(parseSeed('CD1-7K3 QX9AB').seed).toBe('CD1-7K3QX9AB');
    // O -> 0, I and L -> 1
    expect(parseSeed('CD1-OIL00000').seed).toBe('CD1-01100000');
  });

  it('rejects things that are not seeds', () => {
    for (const bad of ['', 'hello', 'CD1-SHORT', 'CD-7K3QX9AB', 'CD1-7K3QX9A!', 'AB1-7K3QX9AB', 'CD1-UUUUUUUU']) {
      expect(parseSeed(bad).valid).toBe(false);
    }
  });

  it('flags a seed made with other data instead of pretending it will repeat', () => {
    const other = DATA_VERSION + 1;
    expect(parseSeed(`CD${other}-7K3QX9AB`)).toMatchObject({ valid: true, version: other, versionMismatch: true });
  });
});
