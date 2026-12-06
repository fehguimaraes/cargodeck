import { describe, it, expect } from 'vitest';
import { resolvePlace, resolveRoute, categoryWeight, REGIONS, HUBS, BASE_CATEGORY_WEIGHT, knownTags, prefixRegions } from './RouteProfiles';
import { COMMODITY_RULES, isCommodityAllowed } from './CommodityRules';
import { CARGO_CATEGORIES, allowedDescriptions } from './CargoCategories';
import { generateCargoLoad } from './CargoGenerator';
import { DATA_VERSION } from './Random';

const seed = (i: number) => `CD${DATA_VERSION}-ROUTE${String(1000 + i)}`;
const base = { aircraftType: 'B77F', totalPayload: 90000, payloadUnit: 'KG' };
const categories = Object.keys(CARGO_CATEGORIES);

const mix = (origin: string, destination: string, seeds = 40) => {
  const counts: Record<string, number> = {};
  let total = 0;
  for (let i = 0; i < seeds; i++) {
    for (const u of generateCargoLoad({ ...base, origin, destination, seed: seed(i) }).ulds) {
      counts[u.category] = (counts[u.category] || 0) + 1;
      total++;
    }
  }
  return (category: string) => (counts[category] || 0) / total;
};

describe('resolving airports', () => {
  it('places an airport by its ICAO prefix', () => {
    expect(resolvePlace('RCTP')).toMatchObject({ known: true, region: 'northeast_asia', country: 'Taiwan' });
    expect(resolvePlace('EGLL')).toMatchObject({ region: 'uk_ireland', country: 'United Kingdom' });
    expect(resolvePlace('LEMD')).toMatchObject({ region: 'europe_south', country: 'Spain' });
    expect(resolvePlace('GCLP')).toMatchObject({ region: 'europe_south', country: 'Spain' }); // Canary Islands, not Africa
    expect(resolvePlace('GMMN')).toMatchObject({ region: 'africa_north' });
    expect(resolvePlace('PANC')).toMatchObject({ region: 'north_america' }); // Alaska is not Oceania
    expect(resolvePlace('PHNL')).toMatchObject({ region: 'north_america' });
    expect(resolvePlace('VHHH')).toMatchObject({ region: 'northeast_asia' }); // not India
    expect(resolvePlace('VTBS')).toMatchObject({ region: 'southeast_asia' });
    expect(resolvePlace('KJFK')).toMatchObject({ region: 'north_america', country: 'United States' });
  });

  it('falls back to the first letter for prefixes it does not list', () => {
    expect(resolvePlace('KXYZ')).toMatchObject({ known: true, region: 'north_america' });
    expect(resolvePlace('YPXX')).toMatchObject({ known: true, region: 'oceania' });
  });

  it('accepts lowercase and spaces', () => {
    expect(resolvePlace(' rctp ').region).toBe('northeast_asia');
  });

  it('leaves unknown codes unknown, with no tags', () => {
    for (const code of ['', null, undefined, 'JFK', 'X', '1234', 'ABCDE']) {
      const place = resolvePlace(code as string);
      expect(place.known).toBe(false);
      expect(place.tags).toEqual([]);
    }
  });

  it('adds hub tags and names', () => {
    const halifax = resolvePlace('CYHZ');
    expect(halifax.hub).toBe('Halifax');
    expect(halifax.tags).toEqual(expect.arrayContaining(['north_america', 'country:Canada', 'atl_seafood']));
  });

  it('describes a route, or says nothing when neither end is known', () => {
    expect(resolveRoute('RCTP', 'EDDF').summary).toBe('Taipei (Northeast Asia) → Frankfurt (Western Europe)');
    expect(resolveRoute('', '').summary).toBeNull();
    expect(resolveRoute('RCTP', '').summary).toContain('Unknown region');
  });
});

describe('route data is consistent', () => {
  it('only uses real categories and sane multipliers', () => {
    for (const [id, region] of Object.entries(REGIONS)) {
      for (const table of [region.export, region.import]) {
        for (const [category, mult] of Object.entries(table)) {
          expect(categories, `${id}: ${category}`).toContain(category);
          expect(mult).toBeGreaterThan(0);
          expect(mult).toBeLessThanOrEqual(5);
        }
      }
    }
    for (const [icao, hub] of Object.entries(HUBS)) {
      for (const category of Object.keys(hub.boost || {})) expect(categories, `${icao}: ${category}`).toContain(category);
    }
    expect(Object.keys(BASE_CATEGORY_WEIGHT).sort()).toEqual([...categories].sort());
  });

  it('points every ICAO prefix at a real region', () => {
    for (const region of prefixRegions()) expect(REGIONS[region], region).toBeDefined();
  });

  it('keeps hubs consistent with their ICAO prefix', () => {
    for (const icao of Object.keys(HUBS)) expect(resolvePlace(icao).known, icao).toBe(true);
  });
});

describe('commodity rules are consistent', () => {
  const descriptions = new Set(categories.flatMap(c => CARGO_CATEGORIES[c].descriptions));

  it('names only commodities that exist', () => {
    for (const name of Object.keys(COMMODITY_RULES)) expect(descriptions.has(name), name).toBe(true);
  });

  it('only uses tags a place can carry (catches typos)', () => {
    const tags = knownTags();
    for (const [name, rule] of Object.entries(COMMODITY_RULES)) {
      for (const list of [rule.from, rule.to, rule.either, rule.notFrom, rule.notTo]) {
        for (const tag of list || []) expect(tags.has(tag), `${name}: ${tag}`).toBe(true);
      }
      expect(rule.why.length).toBeGreaterThan(5);
    }
  });

  it('leaves every category something it can carry on any route', () => {
    for (const category of categories) {
      const free = CARGO_CATEGORIES[category].descriptions.filter(d => !COMMODITY_RULES[d]);
      expect(free.length, category).toBeGreaterThan(0);
      for (const route of [resolveRoute('', ''), resolveRoute('FAOR', 'OMDB'), resolveRoute('KJFK', 'KLAX')]) {
        expect(allowedDescriptions(category, route).length, category).toBeGreaterThan(0);
      }
    }
  });
});

describe('hard exclusions', () => {
  it('only allows lobster out of the Atlantic fishery, to overseas markets', () => {
    const lobster = 'Live lobster shipment';
    expect(isCommodityAllowed(lobster, resolveRoute('CYHZ', 'VHHH'))).toBe(true);
    expect(isCommodityAllowed(lobster, resolveRoute('KBOS', 'EGLL'))).toBe(true);
    expect(isCommodityAllowed(lobster, resolveRoute('VHHH', 'CYHZ'))).toBe(false);
    expect(isCommodityAllowed(lobster, resolveRoute('RJAA', 'KJFK'))).toBe(false);
    expect(isCommodityAllowed(lobster, resolveRoute('OMDB', 'EGLL'))).toBe(false);
    expect(isCommodityAllowed(lobster, resolveRoute('CYHZ', 'KBOS'))).toBe(false); // not within North America
    expect(isCommodityAllowed(lobster, resolveRoute('', ''))).toBe(false); // unknown route never gets restricted goods
  });

  it('keeps tropical goods and horses where they make sense', () => {
    expect(isCommodityAllowed('King crab legs - frozen', resolveRoute('PANC', 'RJAA'))).toBe(true);
    expect(isCommodityAllowed('King crab legs - frozen', resolveRoute('OMDB', 'RJAA'))).toBe(false);
    expect(isCommodityAllowed('Fresh Atlantic salmon', resolveRoute('ENBR', 'RJAA'))).toBe(true);
    expect(isCommodityAllowed('Fresh Atlantic salmon', resolveRoute('VTBS', 'RJAA'))).toBe(false);
    expect(isCommodityAllowed('Fresh prawns', resolveRoute('VTBS', 'EGLL'))).toBe(true);
    expect(isCommodityAllowed('Fresh prawns', resolveRoute('EDDF', 'KJFK'))).toBe(false);
    expect(isCommodityAllowed('Racing horses', resolveRoute('EGLL', 'OMDB'))).toBe(true);
    expect(isCommodityAllowed('Racing horses', resolveRoute('VGHS', 'ZGGG'))).toBe(false);
    expect(isCommodityAllowed('Mining equipment parts', resolveRoute('EDDF', 'FAOR'))).toBe(true);
    expect(isCommodityAllowed('Mining equipment parts', resolveRoute('EDDF', 'KJFK'))).toBe(false);
    expect(isCommodityAllowed('Exotic birds', resolveRoute('VTBS', 'YSSY'))).toBe(false);
  });

  it('never generates a commodity its route forbids, whatever the seed or the category', () => {
    const routes: [string, string][] = [
      ['CYHZ', 'VHHH'], ['VHHH', 'KJFK'], ['RCTP', 'EDDF'], ['ENBR', 'RJAA'], ['FAOR', 'OMDB'],
      ['KJFK', 'KLAX'], ['SCTE', 'KMIA'], ['YSSY', 'WSSS'], ['XXXX', 'YYYY'], ['', '']
    ];
    for (const [origin, destination] of routes) {
      const route = resolveRoute(origin, destination);
      for (let i = 0; i < 25; i++) {
        for (const extra of [{}, ...categories.map(c => ({ cargoMode: 'single', primaryCategory: c }))]) {
          const load = generateCargoLoad({ ...base, origin, destination, seed: seed(i), ...extra });
          for (const uld of load.ulds) {
            expect(isCommodityAllowed(uld.cargo_description, route), `${origin}→${destination}: ${uld.cargo_description}`).toBe(true);
          }
        }
      }
    }
  });
});

describe('weighting by route', () => {
  it('favours what a region exports', () => {
    const taipei = resolveRoute('RCTP', 'EDDF');
    const unknown = resolveRoute('', '');
    expect(categoryWeight(taipei, 'electronics')).toBeGreaterThan(categoryWeight(unknown, 'electronics') * 2);
    expect(categoryWeight(resolveRoute('VGHS', 'EGLL'), 'textiles')).toBeGreaterThan(categoryWeight(unknown, 'textiles') * 2);
    expect(categoryWeight(resolveRoute('ENBR', 'RJAA'), 'seafood')).toBeGreaterThan(categoryWeight(unknown, 'seafood') * 5);
  });

  it('puts less where a region sends little', () => {
    expect(categoryWeight(resolveRoute('OMDB', 'EGLL'), 'automotive')).toBeLessThan(categoryWeight(resolveRoute('', ''), 'automotive') / 2);
  });

  it('shows up in the generated mix', () => {
    const taipei = mix('RCTP', 'EDDF');
    const unknown = mix('', '');
    expect(taipei('electronics')).toBeGreaterThan(unknown('electronics') * 1.8);
    expect(taipei('textiles')).toBeLessThan(unknown('textiles'));
    expect(mix('VGHS', 'EGLL')('textiles')).toBeGreaterThan(0.25);
    expect(mix('ZGGG', 'KMEM')('ecommerce')).toBeGreaterThan(unknown('ecommerce') * 1.4);
  });

  it('still carries a mix: no category takes over a normal route', () => {
    for (const [o, d] of [['RCTP', 'EDDF'], ['KJFK', 'EGLL'], ['OMDB', 'FAOR']]) {
      const share = mix(o, d, 20);
      expect(Math.max(...categories.map(share))).toBeLessThan(0.6);
    }
  });
});

describe('seed and route together', () => {
  it('reproduces the same manifest for the same route', () => {
    const a = generateCargoLoad({ ...base, origin: 'CYHZ', destination: 'VHHH', seed: seed(1) });
    const b = generateCargoLoad({ ...base, origin: 'CYHZ', destination: 'VHHH', seed: seed(1) });
    expect(a).toEqual(b);
  });

  it('gives a different manifest for a different route', () => {
    const a = generateCargoLoad({ ...base, origin: 'CYHZ', destination: 'VHHH', seed: seed(1) });
    const b = generateCargoLoad({ ...base, origin: 'RCTP', destination: 'EDDF', seed: seed(1) });
    expect(a.ulds.map(u => u.category)).not.toEqual(b.ulds.map(u => u.category));
  });

  it('reports the route profile on the manifest', () => {
    expect(generateCargoLoad({ ...base, origin: 'RCTP', destination: 'EDDF', seed: seed(1) }).routeProfile).toBe('Taipei (Northeast Asia) → Frankfurt (Western Europe)');
    expect(generateCargoLoad({ ...base, seed: seed(1) }).routeProfile).toBeNull();
  });
});
