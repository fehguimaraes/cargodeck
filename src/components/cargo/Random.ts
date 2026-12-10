// Seeded randomness, so a manifest can be reproduced from a short, visible code.
//
// Same seed + same flight + same settings => same manifest. The seed carries the data version:
// whenever a change makes the generator produce something different for the same seed (new cargo
// tables, new rules...), bump DATA_VERSION. Old seeds then still parse, but are flagged as made
// with older data instead of silently producing a different manifest.

export const DATA_VERSION = 11;

export interface Rng {
  /** uniform in [0, 1) */
  next(): number;
  /** integer in [0, maxExclusive) */
  int(maxExclusive: number): number;
  /** true with probability p */
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  /** a shuffled copy (Fisher-Yates); the input is left alone */
  shuffle<T>(items: readonly T[]): T[];
  /** pick by weight; non-positive weights are never picked unless every weight is */
  weighted<T>(items: readonly T[], weight: (item: T) => number): T;
}

// xmur3 string hash + mulberry32 generator: small, fast, well known, plenty for a flight sim.
const hashString = (text: string) => {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

const mulberry32 = (seed: number) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const fromNext = (next: () => number): Rng => {
  const int = (maxExclusive: number) => Math.floor(next() * maxExclusive);
  return {
    next,
    int,
    chance: (p) => next() < p,
    pick: (items) => items[int(items.length)],
    shuffle: (items) => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    weighted: (items, weight) => {
      const weights = items.map(item => Math.max(0, weight(item)) || 0);
      const total = weights.reduce((sum, w) => sum + w, 0);
      if (total <= 0) return items[int(items.length)];
      let r = next() * total;
      for (let i = 0; i < items.length; i++) {
        r -= weights[i];
        if (r < 0) return items[i];
      }
      return items[items.length - 1]; // floating point leftovers
    }
  };
};

/**
 * A reproducible generator. Independent `stream`s of one seed do not disturb each other, so
 * changing how many numbers the cargo generator draws does not shift, say, the payload target.
 */
export const createRng = (seed: string, stream = ''): Rng => fromNext(mulberry32(hashString(`${seed}|${stream}`)));

/** Not reproducible: for callers that were not given a seed. */
export const mathRng: Rng = fromNext(Math.random);

// ---- Seed codes: "CD1-7K3QX9AB" = CargoDeck, data version 1, 40 random bits in Crockford base32 ----

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O, U: hard to misread when typed
const CODE_LENGTH = 8;

const randomBelow = (n: number) => {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] % n;
  return Math.floor(Math.random() * n);
};

export const newSeed = (): string => {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[randomBelow(ALPHABET.length)];
  return `CD${DATA_VERSION}-${code}`;
};

export interface ParsedSeed {
  valid: boolean;
  /** normalised form, e.g. "CD1-7K3QX9AB" (only when valid) */
  seed?: string;
  version?: number;
  /** the seed was made with other generation data than this version of CargoDeck has */
  versionMismatch?: boolean;
}

/** Accepts what a person would type or paste: any case, stray spaces, O for 0, I/L for 1. */
export const parseSeed = (input: string): ParsedSeed => {
  const text = (input || '').trim().toUpperCase().replace(/\s+/g, '');
  const match = /^CD(\d{1,3})-([0-9A-Z]{8})$/.exec(text);
  if (!match) return { valid: false };

  const code = match[2].replace(/O/g, '0').replace(/[IL]/g, '1');
  if ([...code].some(ch => !ALPHABET.includes(ch))) return { valid: false };

  const version = Number(match[1]);
  return { valid: true, seed: `CD${version}-${code}`, version, versionMismatch: version !== DATA_VERSION };
};
