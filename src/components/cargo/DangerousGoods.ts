// Dangerous goods: a small table of real UN entries, what a ULD carries of them, the NOTOC lines
// that come out of that, and which classes may not be stowed together.
//
// RELIABILITY: this is simulation-grade data written from the general shape of the ICAO TI / IATA DGR,
// not copied from the current edition. Per-package limits, packing instruction numbers and ERG drill
// codes are the ones that I could recall or cross-check; the segregation matrix in particular is an
// APPROXIMATION of IATA DGR Table 9.3.A and must be checked against the printed table before anyone
// relies on it. Nothing here is for real operations.
//
// Changing any of it changes what a seed generates: bump DATA_VERSION in Random.ts.

import type { Rng } from './Random';

export interface DgEntry {
  /** unique key: the UN number plus what tells variants apart (packing group, battery section) */
  id: string;
  un: string;
  /** proper shipping name */
  psn: string;
  hazClass: string;
  subRisk?: string[];
  pg?: 'I' | 'II' | 'III';
  unit: 'kg' | 'L';
  /** max net quantity per package on a passenger aircraft; null = forbidden there (cargo aircraft only) */
  paxLimit: number | null;
  /** max net quantity per package on a cargo aircraft */
  caoLimit: number;
  /** packing instruction: [passenger, cargo], or one number when both are the same */
  pi: string | [string, string];
  /** IATA emergency response drill code */
  erg: string;
  /** a corrosive that is an acid (matters for segregation from flammable liquids) */
  acidic?: boolean;
  /** lithium batteries: needs the lithium battery handling and the state-of-charge notes */
  lithium?: boolean;
  /** false for what the regulations leave off the NOTOC (lithium batteries under Section II) */
  notoc?: boolean;
  /** shown next to the entry */
  note?: string;
}

const flam = (un: string, psn: string, pg: 'II' | 'III', extra: Partial<DgEntry> = {}): DgEntry => ({
  id: `${un}-${pg}`, un, psn, hazClass: '3', pg, unit: 'L',
  paxLimit: pg === 'II' ? 5 : 60, caoLimit: pg === 'II' ? 60 : 220,
  pi: pg === 'II' ? ['353', '364'] : ['355', '366'], erg: '3L', ...extra
});

export const DG_ENTRIES: DgEntry[] = [
  flam('UN1263', 'Paint (including paint, lacquer, enamel, stain, shellac, varnish, polish, liquid filler and lacquer base)', 'II'),
  flam('UN1263', 'Paint (including paint, lacquer, enamel, stain, shellac, varnish, polish, liquid filler and lacquer base)', 'III'),
  flam('UN1133', 'Adhesives containing flammable liquid', 'II'),
  flam('UN1133', 'Adhesives containing flammable liquid', 'III'),
  flam('UN1993', 'Flammable liquid, n.o.s.', 'II'),
  flam('UN1993', 'Flammable liquid, n.o.s.', 'III'),
  flam('UN1266', 'Perfumery products with flammable solvents', 'II'),
  flam('UN1266', 'Perfumery products with flammable solvents', 'III'),
  { ...flam('UN1230', 'Methanol', 'II'), subRisk: ['6.1'], paxLimit: 1, pi: ['352', '364'], erg: '3H' },
  { id: 'UN1950', un: 'UN1950', psn: 'Aerosols, flammable', hazClass: '2.1', unit: 'kg', paxLimit: 75, caoLimit: 150, pi: '203', erg: '10L' },
  { id: 'UN1760-II', un: 'UN1760', psn: 'Corrosive liquid, n.o.s.', hazClass: '8', pg: 'II', unit: 'L', paxLimit: 1, caoLimit: 30, pi: ['851', '855'], erg: '8L' },
  { id: 'UN1760-III', un: 'UN1760', psn: 'Corrosive liquid, n.o.s.', hazClass: '8', pg: 'III', unit: 'L', paxLimit: 5, caoLimit: 60, pi: ['852', '856'], erg: '8L' },
  { id: 'UN1789-II', un: 'UN1789', psn: 'Hydrochloric acid', hazClass: '8', pg: 'II', unit: 'L', paxLimit: 1, caoLimit: 30, pi: ['851', '855'], erg: '8L', acidic: true },
  { id: 'UN2794', un: 'UN2794', psn: 'Batteries, wet, filled with acid', hazClass: '8', unit: 'kg', paxLimit: 30, caoLimit: 30, pi: '870', erg: '8L', acidic: true },
  { id: 'UN1479-II', un: 'UN1479', psn: 'Oxidizing solid, n.o.s.', hazClass: '5.1', pg: 'II', unit: 'kg', paxLimit: 5, caoLimit: 25, pi: ['558', '562'], erg: '5L' },
  { id: 'UN1325-II', un: 'UN1325', psn: 'Flammable solid, organic, n.o.s.', hazClass: '4.1', pg: 'II', unit: 'kg', paxLimit: 15, caoLimit: 50, pi: ['445', '448'], erg: '4L' },
  { id: 'UN2810-III', un: 'UN2810', psn: 'Toxic liquid, organic, n.o.s.', hazClass: '6.1', pg: 'III', unit: 'L', paxLimit: 60, caoLimit: 220, pi: ['655', '663'], erg: '6L' },
  { id: 'UN3077-III', un: 'UN3077', psn: 'Environmentally hazardous substance, solid, n.o.s.', hazClass: '9', pg: 'III', unit: 'kg', paxLimit: 400, caoLimit: 400, pi: '956', erg: '9L' },
  { id: 'UN3082-III', un: 'UN3082', psn: 'Environmentally hazardous substance, liquid, n.o.s.', hazClass: '9', pg: 'III', unit: 'L', paxLimit: 450, caoLimit: 450, pi: '964', erg: '9L' },
  { id: 'UN1845', un: 'UN1845', psn: 'Dry ice', hazClass: '9', unit: 'kg', paxLimit: 200, caoLimit: 200, pi: '954', erg: '9L', note: 'refrigerant for the cargo it travels with' },
  { id: 'UN3480', un: 'UN3480', psn: 'Lithium ion batteries', hazClass: '9', unit: 'kg', paxLimit: null, caoLimit: 35, pi: '965', erg: '9FZ', lithium: true, note: 'state of charge not above 30%' },
  { id: 'UN3481-I', un: 'UN3481', psn: 'Lithium ion batteries contained in equipment', hazClass: '9', unit: 'kg', paxLimit: 5, caoLimit: 5, pi: '967', erg: '9FZ', lithium: true, note: 'Section I' },
  { id: 'UN3481-II', un: 'UN3481', psn: 'Lithium ion batteries contained in equipment', hazClass: '9', unit: 'kg', paxLimit: 5, caoLimit: 5, pi: '967', erg: '9FZ', lithium: true, notoc: false, note: 'Section II: not on the NOTOC, lithium battery mark required' },
  { id: 'UN3090', un: 'UN3090', psn: 'Lithium metal batteries', hazClass: '9', unit: 'kg', paxLimit: null, caoLimit: 35, pi: '968', erg: '9FZ', lithium: true },
  { id: 'UN3091-I', un: 'UN3091', psn: 'Lithium metal batteries contained in equipment', hazClass: '9', unit: 'kg', paxLimit: 5, caoLimit: 5, pi: '970', erg: '9FZ', lithium: true, note: 'Section I' }
];

export const DG_BY_ID: Record<string, DgEntry> = Object.fromEntries(DG_ENTRIES.map(e => [e.id, e]));

/** What each dangerous-goods commodity of the generator actually is. */
export const DG_COMMODITIES: Record<string, string[]> = {
  'Lithium batteries (Section II)': ['UN3481-II'],
  'Industrial chemicals': ['UN3082-III', 'UN3077-III', 'UN1760-III', 'UN1789-II', 'UN1479-II', 'UN1325-II', 'UN2810-III'],
  'Paint and coatings': ['UN1263-II', 'UN1263-III'],
  'Aerosol products': ['UN1950'],
  'Cleaning agents': ['UN1760-III', 'UN1760-II', 'UN3082-III'],
  'Adhesives and sealants': ['UN1133-II', 'UN1133-III'],
  'Fuel additives': ['UN1993-II', 'UN1993-III', 'UN3082-III'],
  'Laboratory chemicals': ['UN1760-II', 'UN1789-II', 'UN2810-III', 'UN1230-II', 'UN1993-II'],
  'Cosmetic products (flammable)': ['UN1266-II', 'UN1266-III'],
  'Batteries (wet)': ['UN2794']
};

// ---------------------------------------------------------------------------------------------
// Dangerous goods that travel inside other commodities
// ---------------------------------------------------------------------------------------------

/** Cold-chain commodities that ship on dry ice, and how often. Live shellfish travel on gel ice, not dry ice. */
export const DRY_ICE_CHANCE: Record<string, number> = { pharmaceuticals: 0.35, seafood: 0.3 };
export const NO_DRY_ICE = ['Live lobster shipment', 'Live shellfish'];

/** Commodities that contain lithium batteries, and how often. */
export const LITHIUM_COMMODITIES: Record<string, string[]> = {
  electronics: ['Smartphones and tablets', 'Consumer electronics', 'Communication equipment', 'Computer components'],
  ecommerce: ['Express parcels - consolidated', 'Online retail orders', 'Cross-border e-commerce', 'Marketplace shipments', 'Direct-to-consumer goods', 'Small packet post']
};
export const LITHIUM_CHANCE = 0.4;
/** of the shipments that have batteries: Section II (no NOTOC), Section I in equipment, or loose lithium ion (cargo aircraft only) */
export const LITHIUM_KINDS: Array<[string, number]> = [['UN3481-II', 0.8], ['UN3481-I', 0.14], ['UN3480', 0.06]];

/**
 * Which DG entry (if any) a shipment carries, decided when the shipment is made.
 * Dangerous goods are what the commodity is; dry ice and lithium batteries ride inside other commodities.
 */
export const pickDgEntry = (category: string, description: string, rng: Rng): DgEntry | null => {
  const own = DG_COMMODITIES[description];
  if (category === 'dangerous_goods' && own) return DG_BY_ID[rng.pick(own)];

  const iceChance = DRY_ICE_CHANCE[category];
  if (iceChance && !NO_DRY_ICE.includes(description) && rng.chance(iceChance)) return DG_BY_ID['UN1845'];

  if (LITHIUM_COMMODITIES[category]?.includes(description) && rng.chance(LITHIUM_CHANCE)) {
    return DG_BY_ID[rng.weighted(LITHIUM_KINDS, k => k[1])[0]];
  }
  return null;
};

// ---------------------------------------------------------------------------------------------
// A ULD's dangerous goods
// ---------------------------------------------------------------------------------------------

export interface DgLine {
  id: string;
  un: string;
  psn: string;
  hazClass: string;
  subRisk?: string[];
  pg?: string;
  unit: 'kg' | 'L';
  packages: number;
  netPerPackage: number;
  totalNet: number;
  /** needs the Cargo Aircraft Only label (more than a passenger aircraft may carry, or forbidden there) */
  cao: boolean;
  pi: string;
  erg: string;
  acidic?: boolean;
  lithium?: boolean;
  notoc: boolean;
  note?: string;
}

/** Packages are rarely bigger than this, even where the regulations would allow it (a 150 kg box of aerosols is not a thing). */
const TYPICAL_MAX = { L: 60, kg: 50 };
const SIZES = { L: [1, 2, 5, 10, 20, 25, 30, 60, 100, 200, 220, 450], kg: [1, 2, 5, 10, 15, 25, 30, 35, 50, 75, 100, 150, 200, 400] };

/** how much of the ULD's cargo weight is the dangerous good, by kind */
const SHARE = {
  dangerous: [0.5, 0.8],
  dryIce: [0.04, 0.12],
  /** batteries inside equipment are a small part of its weight; loose batteries are a bigger part of the shipment */
  batteryInEquipment: [0.03, 0.1],
  batteryLoose: [0.15, 0.4]
};

const shareOf = (entry: DgEntry, category: string): [number, number] => {
  if (category === 'dangerous_goods') return SHARE.dangerous as [number, number];
  if (entry.id === 'UN1845') return SHARE.dryIce as [number, number];
  return (entry.paxLimit === null ? SHARE.batteryLoose : SHARE.batteryInEquipment) as [number, number];
};

/**
 * Cargo Aircraft Only packages must be stowed where the crew can see and reach them, which on a
 * freighter means the main deck, not a lower hold or the bulk compartment. The regulations leave
 * a few kinds of package out of that: Class 3 packing group III without a subsidiary risk,
 * Division 6.1, Division 6.2, Class 7 and Class 9. (Summary of the DGR rule: check it against the
 * current edition.)
 */
export const accessExempt = (line: Pick<DgLine, 'hazClass' | 'pg' | 'subRisk'>): boolean => {
  if (['6.1', '6.2', '7', '9'].includes(line.hazClass)) return true;
  return line.hazClass === '3' && line.pg === 'III' && !(line.subRisk && line.subRisk.length > 0);
};

/** Must this line be where it can be seen and reached? */
export const needsAccess = (line: Pick<DgLine, 'cao' | 'hazClass' | 'pg' | 'subRisk'>): boolean =>
  line.cao && !accessExempt(line);

/**
 * What a ULD of `weight` kg holds of this entry: whole packages, never above the per-package limit.
 * `accessible` says whether the ULD sits where crew can reach it (the main deck). Anywhere else a
 * package that has to be reachable is not allowed, so the shipper is taken to have packed it in
 * passenger-aircraft sizes, which need no access (when the entry allows those at all).
 */
export const makeDgLine = (entry: DgEntry, category: string, weight: number, rng: Rng, accessible = true): DgLine => {
  const [lo, hi] = shareOf(entry, category);
  const target = Math.max(1, weight * (lo + rng.next() * (hi - lo)));

  const exempt = accessExempt({ hazClass: entry.hazClass, pg: entry.pg, subRisk: entry.subRisk });
  const packLimit = !accessible && !exempt && entry.paxLimit !== null ? entry.paxLimit : entry.caoLimit;
  const sizes = SIZES[entry.unit].filter(s => s <= packLimit && s <= TYPICAL_MAX[entry.unit] && s <= target);
  const netPerPackage = sizes.length > 0 ? rng.pick(sizes.slice(-3)) : 1;
  const packages = Math.max(1, Math.round(target / netPerPackage));
  const cao = entry.paxLimit === null || netPerPackage > entry.paxLimit;
  const pi = Array.isArray(entry.pi) ? entry.pi[cao ? 1 : 0] : entry.pi;

  return {
    id: entry.id, un: entry.un, psn: entry.psn, hazClass: entry.hazClass, subRisk: entry.subRisk, pg: entry.pg,
    unit: entry.unit, packages, netPerPackage, totalNet: packages * netPerPackage, cao, pi, erg: entry.erg,
    acidic: entry.acidic, lithium: entry.lithium, notoc: entry.notoc !== false, note: entry.note
  };
};

export const formatQuantity = (line: Pick<DgLine, 'packages' | 'netPerPackage' | 'unit'>) =>
  `${line.packages} × ${line.netPerPackage} ${line.unit}`;

export const labelsOf = (line: Pick<DgLine, 'hazClass' | 'subRisk'>) => [line.hazClass, ...(line.subRisk || [])];

interface DgUld {
  uld_id: string;
  position?: string;
  section?: string;
  section_name?: string;
  awb_number?: string;
  dg_items?: DgLine[];
  [key: string]: unknown;
}

/** The lines of the NOTOC: every notifiable DG line of every ULD, at the ULD's current position. */
export const buildNotocItems = (ulds: DgUld[]) =>
  ulds.flatMap(uld =>
    (uld.dg_items || [])
      .filter(line => line.notoc)
      .map(line => ({
        uld_id: uld.uld_id,
        position: uld.position,
        section_name: uld.section_name,
        awb_number: uld.awb_number,
        proper_shipping_name: line.psn,
        un_number: line.un,
        class: line.hazClass,
        subsidiary_risk: line.subRisk?.join(', ') || '',
        packing_group: line.pg || '',
        packages: line.packages,
        net_per_package: `${line.netPerPackage} ${line.unit}`,
        quantity: formatQuantity(line),
        net_weight: `${line.totalNet} ${line.unit}`,
        packing_instruction: line.pi,
        cao: line.cao,
        erg: line.erg,
        note: line.note || ''
      }))
  );

// ---------------------------------------------------------------------------------------------
// Segregation: APPROXIMATION of IATA DGR Table 9.3.A (see the note at the top of the file).
// Two packages whose labels are paired here must not share a ULD, nor sit in adjacent positions.
// Subsidiary-risk labels count like primary ones. Classes 6, 7 and 9 and Division 4.1 against the
// others are not restricted by the table itself. Explosives are never generated.
// ---------------------------------------------------------------------------------------------

export const SEGREGATION_NOTE = 'Approximation of IATA DGR Table 9.3.A. Check it against the current DGR before relying on it.';

const ALWAYS: Array<[string, string]> = [
  ['2.1', '5.1'], ['3', '5.1'], ['4.1', '5.1'], ['4.2', '5.1'], ['4.3', '5.1'],
  ['3', '5.2']
];

const pairMatches = (a: string, b: string, x: string, y: string) => (a === x && b === y) || (a === y && b === x);

/** Why two lines may not be stowed together, or null when they may. */
export const segregationConflict = (a: DgLine, b: DgLine): string | null => {
  const la = labelsOf(a);
  const lb = labelsOf(b);

  for (const ca of la) {
    for (const cb of lb) {
      for (const [x, y] of ALWAYS) {
        if (pairMatches(ca, cb, x, y)) return `Class ${ca} (${a.un}) and Class ${cb} (${b.un}) must be segregated`;
      }
      // Corrosives against flammable liquids only when the corrosive is an acid; against 4.2 and 4.3 only when it is a liquid
      if (pairMatches(ca, cb, '3', '8')) {
        const corrosive = ca === '8' ? a : b;
        if (corrosive.acidic) return `Flammable liquid and acid (${a.un} / ${b.un}) must be segregated`;
      }
      if (pairMatches(ca, cb, '4.2', '8') || pairMatches(ca, cb, '4.3', '8')) {
        const corrosive = ca === '8' ? a : b;
        if (corrosive.unit === 'L') return `Class ${ca === '8' ? cb : ca} and a corrosive liquid (${a.un} / ${b.un}) must be segregated`;
      }
    }
  }
  return null;
};
