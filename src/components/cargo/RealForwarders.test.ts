import { describe, it, expect } from 'vitest';
import { realCompaniesFor, realCompanyCountries } from './RealForwarders';
import { resolvePlace, knownTags, HUBS, regionOfCountry, canonicalCountry } from './RouteProfiles';
import { CARGO_CATEGORIES } from './CargoCategories';
import { REAL_WORLD_COMPANIES } from './CompanyData';
import { generateCargoLoad } from './CargoGenerator';
import { DATA_VERSION } from './Random';

const categories = Object.keys(CARGO_CATEGORIES);
const names = (icao: string, category = 'general_freight') => realCompaniesFor(resolvePlace(icao), category).map(c => c.name);

describe('real forwarder data', () => {
  it('lists only countries CargoDeck can place', () => {
    const tags = knownTags();
    for (const country of realCompanyCountries()) expect(tags.has(`country:${country}`), country).toBe(true);
  });

  it('has no repeated names or empty fields within a country', () => {
    for (const icao of ['KJFK', 'EGLL', 'RJAA', 'ZSPD', 'OMDB', 'FAOR', 'VABB', 'SBGR', 'YSSY', 'UUEE']) {
      const list = realCompaniesFor(resolvePlace(icao), 'ecommerce');
      expect(new Set(list.map(c => c.name)).size, icao).toBe(list.length);
      for (const c of list) {
        expect(c.name.trim().length).toBeGreaterThan(1);
        expect(c.type).toMatch(/Forwarder|Express|Postal/);
      }
    }
  });

  it('gives every hub at least three real names to pick from', () => {
    for (const icao of Object.keys(HUBS)) {
      expect(names(icao).length, `${icao} (${HUBS[icao].name})`).toBeGreaterThanOrEqual(3);
    }
  });

  it('knows nothing about airports it cannot place', () => {
    expect(realCompaniesFor(resolvePlace('XXXX'), 'general_freight')).toEqual([]);
    expect(realCompaniesFor(resolvePlace(''), 'general_freight')).toEqual([]);
  });

  it('keeps parcel carriers and postal operators to parcels', () => {
    expect(names('RJAA', 'ecommerce')).toContain('Japan Post');
    expect(names('RJAA', 'ecommerce')).toContain('Sagawa Express');
    for (const category of categories.filter(c => c !== 'ecommerce')) {
      expect(names('RJAA', category)).not.toContain('Japan Post');
      expect(names('RJAA', category)).not.toContain('Sagawa Express');
    }
  });

  it('puts local forwarders next to the global ones', () => {
    expect(names('RJAA')).toEqual(expect.arrayContaining(['Nippon Express', 'Kuehne+Nagel', 'Hankyu Hanshin Express']));
    expect(names('OMDB')).toEqual(expect.arrayContaining(['Aramex', 'GAC', 'DHL Global Forwarding']));
    expect(names('KJFK')).toEqual(expect.arrayContaining(['Expeditors', 'C.H. Robinson']));
    expect(names('HKJK')).toContain('Africa Global Logistics');
    expect(names('FAOR')).toContain('Imperial Logistics');
  });

  it('keeps Western forwarders out of Russia', () => {
    const russia = names('UUEE');
    expect(russia.length).toBeGreaterThanOrEqual(3);
    for (const name of ['Kuehne+Nagel', 'DSV', 'DHL Global Forwarding', 'CEVA Logistics', 'Maersk', 'DB Schenker']) {
      expect(russia).not.toContain(name);
    }
  });

  it('does not put a network where it does not operate', () => {
    expect(names('KJFK')).not.toContain('Africa Global Logistics');
    expect(names('FAOR')).not.toContain('Africa Global Logistics'); // South Africa is not in its network
    expect(names('KJFK')).not.toContain('Bring');
    expect(names('EGLL')).not.toContain('Toll Group');
  });
});

describe('generation with real names', () => {
  const base = { aircraftType: 'B77F', totalPayload: 90000, payloadUnit: 'KG', useRealWorldCompanies: true };
  const seed = (i: number) => `CD${DATA_VERSION}-REAL${String(1000 + i)}`;
  const routes: [string, string][] = [['RJAA', 'KJFK'], ['OMDB', 'FAOR'], ['EGLL', 'VABB'], ['SBGR', 'EDDF'], ['ZSPD', 'UUEE'], ['YSSY', 'WSSS'], ['HKJK', 'LTFM']];

  const directNames = (country: string | null) => new Set(
    Object.values(REAL_WORLD_COMPANIES).flatMap(c => [...c.shippers, ...c.consignees]).filter(c => canonicalCountry(c.country) === country).map(c => c.name)
  );

  it('names only real forwarders, carriers or curated companies of the right country', () => {
    for (const [o, d] of routes) {
      const from = resolvePlace(o);
      const to = resolvePlace(d);
      for (let i = 0; i < 10; i++) {
        for (const u of generateCargoLoad({ ...base, origin: o, destination: d, seed: seed(i) }).ulds) {
          const shippers = new Set([...realCompaniesFor(from, u.category).map(c => c.name), ...directNames(from.country)]);
          const consignees = new Set([...realCompaniesFor(to, u.category).map(c => c.name), ...directNames(to.country)]);
          expect(shippers.has(u.shipper.name), `${o} ${u.category}: ${u.shipper.name}`).toBe(true);
          expect(consignees.has(u.consignee.name), `${d} ${u.category}: ${u.consignee.name}`).toBe(true);
          expect(regionOfCountry(u.shipper.country)).toBe(from.region);
          expect(regionOfCountry(u.consignee.country)).toBe(to.region);
        }
      }
    }
  });

  it('is mostly forwarders, as on real master waybills', () => {
    const types: string[] = [];
    for (let i = 0; i < 20; i++) {
      for (const u of generateCargoLoad({ ...base, origin: 'RJAA', destination: 'KJFK', seed: seed(i) }).ulds) types.push(u.shipper.type);
    }
    const share = types.filter(t => t === 'Freight Forwarder').length / types.length;
    expect(share).toBeGreaterThan(0.5);
  });

  it('shows several different companies on one manifest', () => {
    const load = generateCargoLoad({ ...base, origin: 'RJAA', destination: 'KJFK', seed: seed(1) });
    expect(new Set(load.ulds.map(u => u.shipper.name)).size).toBeGreaterThan(3);
  });

  it('falls back to made-up names for a country with nobody listed, still in that country', () => {
    const place = resolvePlace('VNKT'); // Nepal
    expect(place.country).toBe('Nepal');
    const load = generateCargoLoad({ ...base, origin: 'VNKT', destination: 'EDDF', seed: seed(2) });
    for (const u of load.ulds) expect(canonicalCountry(u.shipper.country)).toBe('Nepal');
  });

  it('is reproducible', () => {
    const run = () => generateCargoLoad({ ...base, origin: 'OMDB', destination: 'FAOR', seed: seed(5) });
    expect(run()).toEqual(run());
  });

  it('never uses a real name when real names are off', () => {
    const real = new Set(realCompaniesFor(resolvePlace('RJAA'), 'ecommerce').map(c => c.name));
    for (let i = 0; i < 10; i++) {
      const load = generateCargoLoad({ ...base, useRealWorldCompanies: false, origin: 'RJAA', destination: 'KJFK', seed: seed(i) });
      for (const u of load.ulds) expect(real.has(u.shipper.name)).toBe(false);
    }
  });
});
