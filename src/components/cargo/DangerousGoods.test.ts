import { describe, it, expect } from 'vitest';
import {
  DG_ENTRIES, DG_BY_ID, DG_COMMODITIES, FROZEN_ICE_CHANCE, NO_DRY_ICE, LITHIUM_COMMODITIES, LITHIUM_KINDS,
  makeDgLine, buildNotocItems, segregationConflict, pickDgEntry, formatQuantity
} from './DangerousGoods';
import type { DgLine } from './DangerousGoods';
import { CARGO_CATEGORIES } from './CargoCategories';
import { generateCargoLoad } from './CargoGenerator';
import { FROZEN_COMMODITIES } from './Refrigeration';
import { validateCargoLoad, getValidationRules } from './ValidationEngine';
import { AIRCRAFT_CONFIGS } from './AircraftData';
import { createRng, DATA_VERSION } from './Random';

const rng = (s = 'dg') => createRng(`CD${DATA_VERSION}-${s}`);
const line = (id: string, weight = 3000, category = 'dangerous_goods', seed = 'a'): DgLine => makeDgLine(DG_BY_ID[id], category, weight, rng(seed));
const descriptions = (category: string): string[] => CARGO_CATEGORIES[category].descriptions;

describe('the DG table', () => {
  it('has unique ids and well-formed entries', () => {
    expect(new Set(DG_ENTRIES.map(e => e.id)).size).toBe(DG_ENTRIES.length);
    for (const e of DG_ENTRIES) {
      expect(e.un, e.id).toMatch(/^UN\d{4}$/);
      expect(e.id.startsWith(e.un), e.id).toBe(true);
      expect(['1', '2.1', '2.2', '2.3', '3', '4.1', '4.2', '4.3', '5.1', '5.2', '6.1', '6.2', '7', '8', '9']).toContain(e.hazClass);
      if (e.pg) expect(['I', 'II', 'III']).toContain(e.pg);
      expect(e.caoLimit, e.id).toBeGreaterThan(0);
      if (e.paxLimit !== null) expect(e.paxLimit, e.id).toBeLessThanOrEqual(e.caoLimit);
      expect(e.erg, e.id).toMatch(/^\d{1,2}[A-Z]{1,3}$/);
      expect(Array.isArray(e.pi) ? e.pi.length : 1).toBeGreaterThan(0);
      expect(e.psn.length).toBeGreaterThan(3);
    }
  });

  it('never makes explosives, radioactive material or infectious substances', () => {
    for (const e of DG_ENTRIES) expect(['1', '6.2', '7'].includes(e.hazClass), e.id).toBe(false);
  });

  it('gets the well known entries right', () => {
    expect(DG_BY_ID['UN3480'].paxLimit).toBeNull(); // lithium ion on its own: cargo aircraft only
    expect(DG_BY_ID['UN3480'].caoLimit).toBe(35);
    expect(DG_BY_ID['UN1845']).toMatchObject({ hazClass: '9', caoLimit: 200 });
    expect(DG_BY_ID['UN1950']).toMatchObject({ hazClass: '2.1', paxLimit: 75, caoLimit: 150 });
    expect(DG_BY_ID['UN3481-II'].notoc).toBe(false); // Section II is left off the NOTOC
    expect(DG_BY_ID['UN1230-II'].subRisk).toEqual(['6.1']);
  });
});

describe('what the generator\'s commodities really are', () => {
  it('maps every dangerous-goods commodity to real entries, and nothing else', () => {
    expect(Object.keys(DG_COMMODITIES).sort()).toEqual([...descriptions('dangerous_goods')].sort());
    for (const ids of Object.values(DG_COMMODITIES)) for (const id of ids) expect(DG_BY_ID[id], id).toBeDefined();
  });

  it('only puts dry ice and batteries inside commodities that exist', () => {
    for (const d of FROZEN_COMMODITIES) expect(descriptions('seafood')).toContain(d);
    expect(FROZEN_ICE_CHANCE).toBeGreaterThan(0.5);
    for (const d of NO_DRY_ICE) expect(descriptions('seafood')).toContain(d);
    for (const [category, list] of Object.entries(LITHIUM_COMMODITIES)) {
      for (const d of list) expect(descriptions(category), d).toContain(d);
    }
    for (const [id] of LITHIUM_KINDS) expect(DG_BY_ID[id].lithium).toBe(true);
    expect(LITHIUM_KINDS.reduce((s, [, p]) => s + p, 0)).toBeCloseTo(1, 5);
  });

  it('decides what a shipment carries from what it is', () => {
    expect(pickDgEntry('dangerous_goods', 'Paint and coatings', rng())!.un).toBe('UN1263');
    expect(pickDgEntry('dangerous_goods', 'Aerosol products', rng())!.id).toBe('UN1950');
    expect(pickDgEntry('general_freight', 'Household goods', rng())).toBeNull();
    expect(pickDgEntry('industrial_machinery', 'Turbine parts', rng())).toBeNull();
    // live shellfish never travel on dry ice
    for (let i = 0; i < 60; i++) expect(pickDgEntry('seafood', 'Live shellfish', rng(`s${i}`))).toBeNull();
  });
});

describe('a ULD\'s dangerous goods', () => {
  it('are whole packages, within the package limit and the ULD\'s weight', () => {
    for (const entry of DG_ENTRIES) {
      for (const weight of [400, 1500, 3000, 6000]) {
        for (let i = 0; i < 5; i++) {
          const l = makeDgLine(entry, entry.id === 'UN1845' ? 'pharmaceuticals' : 'dangerous_goods', weight, rng(`${entry.id}${weight}${i}`));
          expect(Number.isInteger(l.packages), entry.id).toBe(true);
          expect(l.packages).toBeGreaterThanOrEqual(1);
          expect(l.netPerPackage, entry.id).toBeLessThanOrEqual(entry.caoLimit);
          expect(l.totalNet).toBe(l.packages * l.netPerPackage);
          expect(l.totalNet, `${entry.id} in ${weight} kg`).toBeLessThanOrEqual(weight);
        }
      }
    }
  });

  it('flags Cargo Aircraft Only when a passenger aircraft could not take it', () => {
    for (let i = 0; i < 20; i++) {
      expect(line('UN3480', 3000, 'electronics', `x${i}`).cao).toBe(true);
      const paint = line('UN1263-II', 3000, 'dangerous_goods', `p${i}`);
      expect(paint.cao).toBe(paint.netPerPackage > 5);
      // the packing instruction follows the aircraft it is packed for
      expect(paint.pi).toBe(paint.cao ? '364' : '353');
    }
    expect(line('UN1845', 2000, 'pharmaceuticals').cao).toBe(false);
  });

  it('say how many packages of how much', () => {
    expect(formatQuantity({ packages: 4, netPerPackage: 60, unit: 'L' })).toBe('4 × 60 L');
  });

  it('become NOTOC lines at the ULD\'s current position, leaving out what the NOTOC does not list', () => {
    const uld = { uld_id: 'PMC0001ABC', position: 'EL', section_name: 'Main Deck', awb_number: '125-1', dg_items: [line('UN1263-II'), line('UN3481-II', 2000, 'electronics')] };
    const items = buildNotocItems([uld]);
    expect(items).toHaveLength(1); // Section II is not on the NOTOC
    expect(items[0]).toMatchObject({ uld_id: 'PMC0001ABC', position: 'EL', un_number: 'UN1263', class: '3', packing_group: 'II' });

    const moved = buildNotocItems([{ ...uld, position: 'JR' }]);
    expect(moved[0].position).toBe('JR');
    expect(buildNotocItems([{ uld_id: 'X' }])).toEqual([]);
  });
});

describe('segregation (approximation of Table 9.3.A)', () => {
  it('keeps flammable liquids from oxidizers, and anything from 5.1 where listed', () => {
    expect(segregationConflict(line('UN1263-II'), line('UN1479-II'))).not.toBeNull();
    expect(segregationConflict(line('UN1950'), line('UN1479-II'))).not.toBeNull(); // 2.1 and 5.1
    expect(segregationConflict(line('UN1325-II'), line('UN1479-II'))).not.toBeNull(); // 4.1 and 5.1
    expect(segregationConflict(line('UN1479-II'), line('UN1263-II'))).not.toBeNull(); // symmetric
  });

  it('counts subsidiary risks like primary ones', () => {
    // methanol is class 3 with a toxic subsidiary risk: still a flammable liquid
    expect(segregationConflict(line('UN1230-II'), line('UN1479-II'))).not.toBeNull();
  });

  it('separates flammable liquids from acids, but not from other corrosives', () => {
    expect(segregationConflict(line('UN1263-II'), line('UN1789-II'))).not.toBeNull();
    expect(segregationConflict(line('UN1263-II'), line('UN2794'))).not.toBeNull();
    expect(segregationConflict(line('UN1263-II'), line('UN1760-II'))).toBeNull();
  });

  it('leaves compatible goods alone', () => {
    expect(segregationConflict(line('UN1263-II'), line('UN1993-II'))).toBeNull();
    expect(segregationConflict(line('UN3480'), line('UN1263-II'))).toBeNull();
    expect(segregationConflict(line('UN1845'), line('UN1479-II'))).toBeNull();
    expect(segregationConflict(line('UN3082-III'), line('UN1479-II'))).toBeNull();
    expect(segregationConflict(line('UN2810-III'), line('UN1479-II'))).toBeNull();
  });
});

describe('the dgSegregation rule', () => {
  const config = AIRCRAFT_CONFIGS['B77F'];
  const uld = (id: string, position: string, ...lines: DgLine[]) =>
    ({ uld_id: id, section: 'mainDeck', position, dg_items: lines, hazmat: lines.some(l => l.notoc) });
  const run = (ulds, enabled = null) => validateCargoLoad(ulds, { aircraftConfig: config }, enabled).warnings.find(w => w.ruleId === 'dgSegregation');

  it('flags incompatible goods in adjacent ULDs', () => {
    const w = run([uld('A', 'EL', line('UN1263-II')), uld('B', 'ER', line('UN1479-II'))]);
    expect(w).toBeDefined();
    expect(w!.affectedUlds.sort()).toEqual(['A', 'B']);
    expect(w!.message).toContain('adjacent');
    // diagonals count as neighbours too
    expect(run([uld('A', 'EL', line('UN1263-II')), uld('B', 'FR', line('UN1479-II'))])).toBeDefined();
  });

  it('flags incompatible goods in the same ULD', () => {
    const w = run([uld('A', 'EL', line('UN1263-II'), line('UN1479-II'))]);
    expect(w).toBeDefined();
    expect(w!.message).toContain('same ULD');
  });

  it('is satisfied by moving them apart', () => {
    expect(run([uld('A', 'EL', line('UN1263-II')), uld('B', 'HR', line('UN1479-II'))])).toBeUndefined();
  });

  it('does not judge ULDs in different sections as neighbours', () => {
    const lower = { ...uld('B', '11L', line('UN1479-II')), section: 'forwardHold' };
    expect(run([uld('A', 'EL', line('UN1263-II')), lower])).toBeUndefined();
  });

  it('ignores goods that are not on the NOTOC', () => {
    expect(run([uld('A', 'EL', line('UN1263-II')), uld('B', 'ER', line('UN3481-II', 2000, 'electronics'))])).toBeUndefined();
  });

  it('only checks inside a ULD when the aircraft layout is unknown', () => {
    const ulds = [uld('A', 'EL', line('UN1263-II')), uld('B', 'ER', line('UN1479-II'))];
    expect(validateCargoLoad(ulds, {}).warnings.find(w => w.ruleId === 'dgSegregation')).toBeUndefined();
  });

  it('can be switched off, and shows up in the settings list', () => {
    const ulds = [uld('A', 'EL', line('UN1263-II')), uld('B', 'ER', line('UN1479-II'))];
    expect(run(ulds, { dgSegregation: false })).toBeUndefined();
    const rule = getValidationRules().find(r => r.id === 'dgSegregation');
    expect(rule).toBeDefined();
    expect(rule!.description).toContain('Approximation');
  });
});

describe('generated dangerous goods', () => {
  const base = { aircraftType: 'B77F', totalPayload: 95000, payloadUnit: 'KG', origin: 'ZGGG', destination: 'KMEM' };
  const loads = Array.from({ length: 40 }, (_, i) => generateCargoLoad({ ...base, seed: `CD${DATA_VERSION}-DGEN${1000 + i}` }));
  const ulds = loads.flatMap(l => l.ulds);

  it('uses only entries from the table, with limits respected', () => {
    const lines = ulds.flatMap(u => u.dg_items as DgLine[]);
    expect(lines.length).toBeGreaterThan(20);
    for (const l of lines) {
      const entry = DG_BY_ID[l.id];
      expect(entry, l.id).toBeDefined();
      expect(l.un).toBe(entry.un);
      expect(l.netPerPackage).toBeLessThanOrEqual(entry.caoLimit);
    }
  });

  it('puts exactly the notifiable lines on the NOTOC, with real UN numbers', () => {
    const real = new Set(DG_ENTRIES.map(e => e.un));
    for (const load of loads) {
      const expected = load.ulds.flatMap(u => u.dg_items.filter(l => l.notoc)).length;
      expect(load.notocItems).toHaveLength(expected);
      for (const item of load.notocItems) expect(real.has(item.un_number), item.un_number).toBe(true);
      expect(load.notocRequired).toBe(load.ulds.some(u => u.notoc_required));
    }
  });

  it('flags a ULD as hazmat when it has a notifiable line, and as lithium when it has batteries', () => {
    for (const u of ulds) {
      expect(u.hazmat).toBe(u.dg_items.some(l => l.notoc));
      expect(u.lithium_battery).toBe(u.dg_items.some(l => l.lithium));
      expect(u.notoc_required).toBe(u.hazmat || u.category === 'live_animals' || !!u.temp_controlled);
    }
  });

  it('keeps one dangerous good per shipment, the same in every part', () => {
    const byAwb = new Map<string, string>();
    for (const u of ulds) {
      const key = `${u.awb_number}`;
      const ids = u.dg_items.map(l => l.id).join(',');
      if (byAwb.has(key) && key.length > 0) expect(byAwb.get(key), key).toBe(ids);
      byAwb.set(key, ids);
    }
  });

  it('puts dry ice only in cold-chain commodities, and lithium only in electronics and parcels', () => {
    const lines = ulds.flatMap(u => u.dg_items.map(l => ({ l, u })));
    const dry = lines.filter(x => x.l.un === 'UN1845');
    const batteries = lines.filter(x => x.l.lithium);
    expect(dry.length).toBeGreaterThan(0);
    expect(batteries.length).toBeGreaterThan(0);
    for (const { u } of dry) {
      expect(['pharmaceuticals', 'seafood']).toContain(u.category);
      expect(NO_DRY_ICE).not.toContain(u.cargo_description);
    }
    for (const { u } of batteries) {
      if (u.category !== 'dangerous_goods') expect(['electronics', 'ecommerce']).toContain(u.category);
    }
  });

  it('leaves Section II lithium off the NOTOC but still marks the ULD', () => {
    const sectionII = ulds.filter(u => u.dg_items.some(l => l.id === 'UN3481-II'));
    expect(sectionII.length).toBeGreaterThan(0);
    for (const u of sectionII) {
      expect(u.hazmat).toBe(false);
      expect(u.lithium_battery).toBe(true);
    }
  });

  it('mentions dry ice and CAO in the dispatcher remarks', () => {
    const text = loads.flatMap(l => l.remarks).join('\n');
    expect(text).toContain('DRY ICE (UN1845)');
    expect(text).toMatch(/\d+ CAO/);
  });

  it('is reproducible', () => {
    const seed = `CD${DATA_VERSION}-DGEN1005`;
    expect(generateCargoLoad({ ...base, seed })).toEqual(generateCargoLoad({ ...base, seed }));
  });
});
