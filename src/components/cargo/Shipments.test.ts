import { describe, it, expect } from 'vitest';
import { generateCargoLoad, MAX_SHIPMENT_ULDS } from './CargoGenerator';
import { FICTIONAL_COMPANIES, REAL_WORLD_COMPANIES, getRandomCompany } from './CompanyData';
import { generateRegionalCompany } from './RegionalCompanies';
import { CARGO_CATEGORIES } from './CargoCategories';
import { resolvePlace, regionOfCountry, canonicalCountry } from './RouteProfiles';
import { createRng, DATA_VERSION } from './Random';
import { partLabel, otherParts } from './ShipmentInfo';

const seed = (i: number) => `CD${DATA_VERSION}-SHIP${String(1000 + i)}`;
const base = { aircraftType: 'B77F', totalPayload: 90000, payloadUnit: 'KG' };

const groups = (ulds) => {
  const map = new Map<string, typeof ulds>();
  for (const u of ulds) map.set(u.awb_number, [...(map.get(u.awb_number) || []), u]);
  return [...map.values()];
};

describe('shipments spanning several ULDs', () => {
  const loads = Array.from({ length: 30 }, (_, i) => generateCargoLoad({ ...base, origin: 'RCTP', destination: 'EDDF', seed: seed(i) }));

  it('numbers the parts of every shipment 1..n and says how many there are', () => {
    for (const load of loads) {
      for (const parts of groups(load.ulds)) {
        expect(parts.map(u => u.shipment_part)).toEqual(parts.map((_, i) => i + 1));
        for (const u of parts) expect(u.shipment_parts).toBe(parts.length);
      }
    }
  });

  it('keeps one commodity, shipper and consignee per shipment, and totals its weight', () => {
    for (const load of loads) {
      for (const parts of groups(load.ulds)) {
        const [first] = parts;
        for (const u of parts) {
          expect(u.cargo_description).toBe(first.cargo_description);
          expect(u.category).toBe(first.category);
          expect(u.shipper).toEqual(first.shipper);
          expect(u.consignee).toEqual(first.consignee);
          expect(u.shipment_weight).toBe(parts.reduce((sum, p) => sum + p.weight, 0));
        }
      }
    }
  });

  it('makes shipments of more than one ULD, but mostly small ones', () => {
    const sizes = loads.flatMap(l => groups(l.ulds).map(g => g.length));
    const average = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    expect(Math.max(...sizes)).toBeGreaterThan(1);
    expect(average).toBeGreaterThan(1.4);
    expect(average).toBeLessThan(3);
    expect(sizes.filter(s => s === 1).length / sizes.length).toBeGreaterThan(0.25);
  });

  it('never exceeds the size a category allows', () => {
    for (const load of loads) {
      for (const parts of groups(load.ulds)) {
        expect(parts.length).toBeLessThanOrEqual(MAX_SHIPMENT_ULDS[parts[0].category]);
      }
    }
  });

  it('has a size limit for every category', () => {
    expect(Object.keys(MAX_SHIPMENT_ULDS).sort()).toEqual(Object.keys(CARGO_CATEGORIES).sort());
  });

  it('keeps the total weight of the manifest equal to the sum of its ULDs', () => {
    for (const load of loads) expect(load.totalWeight).toBe(Math.round(load.ulds.reduce((s, u) => s + u.weight, 0)));
  });
});

describe('ShipmentInfo', () => {
  const ulds = [
    { uld_id: 'A', awb_number: '1', shipment_part: 1, shipment_parts: 3 },
    { uld_id: 'C', awb_number: '1', shipment_part: 3, shipment_parts: 3 },
    { uld_id: 'B', awb_number: '1', shipment_part: 2, shipment_parts: 3 },
    { uld_id: 'D', awb_number: '2', shipment_part: 1, shipment_parts: 1 }
  ];
  it('labels only shipments with several parts', () => {
    expect(partLabel(ulds[0])).toBe('1/3');
    expect(partLabel(ulds[3])).toBeNull();
  });
  it('lists the other parts in order', () => {
    expect(otherParts(ulds, ulds[0]).map(u => u.uld_id)).toEqual(['B', 'C']);
    expect(otherParts(ulds, ulds[3])).toEqual([]);
  });
});

describe('companies near the route', () => {
  const routes: [string, string][] = [
    ['CYHZ', 'VHHH'], ['FAOR', 'OMDB'], ['SBGR', 'KMIA'], ['YSSY', 'WSSS'], ['LTFM', 'HKJK'],
    ['RCTP', 'EDDF'], ['ENBR', 'RJAA'], ['VGHS', 'EGLL'], ['ZGGG', 'KMEM'], ['SCTE', 'KJFK']
  ];

  it('puts the shipper in the origin region and the consignee in the destination region', () => {
    for (const real of [false, true]) {
      for (const [o, d] of routes) {
        const from = resolvePlace(o);
        const to = resolvePlace(d);
        for (let i = 0; i < 12; i++) {
          const load = generateCargoLoad({ ...base, origin: o, destination: d, useRealWorldCompanies: real, seed: seed(i) });
          for (const u of load.ulds) {
            expect(regionOfCountry(u.shipper.country), `${o}: ${u.shipper.name}`).toBe(from.region);
            expect(regionOfCountry(u.consignee.country), `${d}: ${u.consignee.name}`).toBe(to.region);
          }
        }
      }
    }
  });

  it('puts them in the airport\'s own country when the country is known', () => {
    for (const [o, d] of routes) {
      const from = resolvePlace(o);
      const to = resolvePlace(d);
      const load = generateCargoLoad({ ...base, origin: o, destination: d, seed: seed(3) });
      for (const u of load.ulds) {
        expect(canonicalCountry(u.shipper.country), o).toBe(from.country);
        expect(canonicalCountry(u.consignee.country), d).toBe(to.country);
      }
    }
  });

  it('uses curated companies too, not only made-up ones', () => {
    const curated = new Set<string>();
    for (const pool of [FICTIONAL_COMPANIES, REAL_WORLD_COMPANIES]) {
      for (const cat of Object.values(pool)) for (const list of [cat.shippers, cat.consignees]) list?.forEach(c => curated.add(c.name));
    }
    const names = Array.from({ length: 20 }, (_, i) => generateCargoLoad({ ...base, origin: 'CYHZ', destination: 'VHHH', seed: seed(i) }))
      .flatMap(l => l.ulds.flatMap(u => [u.shipper.name, u.consignee.name]));
    expect(names.some(n => curated.has(n))).toBe(true);
    expect(names.some(n => !curated.has(n))).toBe(true);
  });

  it('leaves the choice open when the airport is unknown', () => {
    const countries = new Set(
      Array.from({ length: 10 }, (_, i) => generateCargoLoad({ ...base, origin: 'XXXX', destination: '', seed: seed(i) }))
        .flatMap(l => l.ulds.map(u => u.shipper.country))
    );
    expect(countries.size).toBeGreaterThan(3);
  });

  it('every curated company is in a country CargoDeck can place', () => {
    for (const pool of [FICTIONAL_COMPANIES, REAL_WORLD_COMPANIES]) {
      for (const [category, data] of Object.entries(pool)) {
        for (const c of [...(data.shippers || []), ...(data.consignees || [])]) {
          expect(regionOfCountry(c.country), `${category}: ${c.name} (${c.country})`).not.toBeNull();
        }
      }
    }
  });
});

describe('made-up regional companies', () => {
  const sao = resolvePlace('SBGR');
  it('are in the airport\'s country, with its legal form', () => {
    const company = generateRegionalCompany('automotive', 'shipper', sao, [], createRng('CD2-AAAAAAAA'));
    expect(company.country).toBe('Brazil');
    expect(company.name).toMatch(/Ltda\.$/);
    expect(company.type.length).toBeGreaterThan(3);
  });

  it('use the short country names of the curated tables', () => {
    expect(generateRegionalCompany('general_freight', 'shipper', resolvePlace('KJFK'), [], createRng('x')).country).toBe('USA');
    expect(generateRegionalCompany('general_freight', 'shipper', resolvePlace('OMDB'), [], createRng('x')).country).toBe('UAE');
  });

  it('stay in the region for countries without a city list', () => {
    const odd = resolvePlace('HZZZ'); // unlisted prefix: placed only by its first letter (Africa)
    expect(odd.known).toBe(true);
    const company = generateRegionalCompany('seafood', 'consignee', odd, [], createRng('y'));
    expect(regionOfCountry(company.country)).toBe(odd.region);
  });

  it('avoid names already on the manifest', () => {
    const rng = createRng('CD2-BBBBBBBB');
    const used: string[] = [];
    for (let i = 0; i < 25; i++) used.push(generateRegionalCompany('pharmaceuticals', 'consignee', sao, used, rng).name);
    expect(new Set(used).size).toBeGreaterThan(18);
  });

  it('are reproducible', () => {
    const make = () => generateRegionalCompany('seafood', 'shipper', resolvePlace('CYHZ'), [], createRng('CD2-CCCCCCCC'));
    expect(make()).toEqual(make());
  });

  it('are what getRandomCompany falls back to when the tables have nobody there', () => {
    const company = getRandomCompany('automotive', 'shipper', [], { near: sao, rng: createRng('z') });
    expect(company.country).toBe('Brazil');
  });
});
