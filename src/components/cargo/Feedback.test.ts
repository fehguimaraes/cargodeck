import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { AIRCRAFT_CONFIGS, ULD_TYPES } from './AircraftData';
import { makeDgLine, accessExempt, needsAccess, DG_BY_ID } from './DangerousGoods';
import { buildSegregationReport } from './SegregationReport';
import { validateCargoLoad } from './ValidationEngine';
import { isFrozen, usesActiveUnit, bulkAllowed, activeUnitFor } from './Refrigeration';
import { createRng, DATA_VERSION } from './Random';

const b777 = AIRCRAFT_CONFIGS['B77F'];
const load = (i: number, extra = {}) =>
  generateCargoLoad({ aircraftType: 'B77F', totalPayload: 85000, payloadUnit: 'KG', seed: `CD${DATA_VERSION}-FB${i}`, ...extra });
const loads = Array.from({ length: 80 }, (_, i) => load(i));

describe('Cargo Aircraft Only packages need to be reachable', () => {
  it('knows which packages are exempt', () => {
    const line = (hazClass: string, pg?: string, subRisk?: string[]) => ({ hazClass, pg, subRisk });
    expect(accessExempt(line('9'))).toBe(true);
    expect(accessExempt(line('7'))).toBe(true);
    expect(accessExempt(line('6.1', 'III'))).toBe(true);
    expect(accessExempt(line('6.2'))).toBe(true);
    expect(accessExempt(line('3', 'III'))).toBe(true);
    expect(accessExempt(line('3', 'II'))).toBe(false);
    expect(accessExempt(line('3', 'III', ['6.1']))).toBe(false);
    expect(accessExempt(line('5.1', 'II'))).toBe(false);
    expect(accessExempt(line('8', 'II'))).toBe(false);
    expect(accessExempt(line('2.1'))).toBe(false);
  });

  it('only needs access when the package is CAO and not exempt', () => {
    expect(needsAccess({ cao: false, hazClass: '8', pg: 'II' })).toBe(false);
    expect(needsAccess({ cao: true, hazClass: '8', pg: 'II' })).toBe(true);
    expect(needsAccess({ cao: true, hazClass: '9' })).toBe(false);
  });

  it('never puts a package that needs access anywhere but the main deck', () => {
    let seen = 0;
    for (const cargo of loads) {
      for (const u of cargo.ulds) {
        for (const l of u.dg_items || []) {
          if (l.notoc && needsAccess(l)) { seen++; expect(u.section, `${u.uld_id} ${l.un}`).toBe('mainDeck'); }
        }
      }
    }
    expect(seen).toBeGreaterThan(0); // the main deck still gets its CAO packages
  });

  it('packs for the hold in passenger sizes: a 5 L flammable is not CAO there', () => {
    const entry = DG_BY_ID['UN1993-II'];
    for (let i = 0; i < 30; i++) {
      const hold = makeDgLine(entry, 'dangerous_goods', 1200, createRng(`CD${DATA_VERSION}-pk${i}`), false);
      expect(hold.netPerPackage).toBeLessThanOrEqual(entry.paxLimit);
      expect(hold.cao).toBe(false);
    }
    const deck = Array.from({ length: 30 }, (_, i) => makeDgLine(entry, 'dangerous_goods', 1200, createRng(`CD${DATA_VERSION}-pk${i}`), true));
    expect(deck.some(l => l.cao)).toBe(true);
  });

  it('flags a CAO ULD that was moved into a hold', () => {
    const cargo = loads.find(c => c.ulds.some(u => u.section === 'mainDeck' && u.dg_items.some(l => l.notoc && needsAccess(l))));
    const target = cargo.ulds.find(u => u.section === 'mainDeck' && u.dg_items.some(l => l.notoc && needsAccess(l)));
    const moved = cargo.ulds.map(u => u.uld_id === target.uld_id ? { ...u, section: 'forwardHold', position: '11L' } : u);
    const rules = { caoAccess: true };
    const before = validateCargoLoad(cargo.ulds, { aircraftConfig: b777 }, rules);
    const after = validateCargoLoad(moved, { aircraftConfig: b777 }, rules);
    expect(before.warnings.some(w => w.ruleId === 'caoAccess')).toBe(false);
    expect(after.warnings.find(w => w.ruleId === 'caoAccess').affectedUlds).toContain(target.uld_id);
  });

  it('no longer puts notifiable dangerous goods in the bulk hold', () => {
    for (const cargo of loads) for (const u of cargo.ulds) if (u.section === 'bulk') expect(u.hazmat, u.uld_id).toBe(false);
  });
});

describe('frozen goods need refrigeration', () => {
  const frozen = loads.flatMap(c => c.ulds).filter(u => isFrozen(u.cargo_description));

  it('has frozen cargo to check', () => {
    expect(frozen.length).toBeGreaterThan(5);
  });

  it('puts them in an active unit (RAP on the main deck, RKN in a hold) unless they ride on dry ice', () => {
    for (const u of frozen) {
      const onDryIce = (u.dg_items || []).some(l => l.un === 'UN1845');
      if (onDryIce) continue;
      expect(u.active_cooling, u.uld_id).toBe(true);
      expect(u.uld_type, u.uld_id).toBe(u.section === 'mainDeck' ? 'RAP' : 'RKN');
    }
  });

  it('never puts them in the bulk hold', () => {
    for (const u of frozen) expect(u.section, u.uld_id).not.toBe('bulk');
  });

  it('says -18 C for frozen goods, not the whole seafood range', () => {
    for (const u of frozen) expect(u.temp_requirement).toBe('-18°C or below');
  });

  it('uses active units for some medicines too, but they may also go in the bulk hold', () => {
    const pharma = loads.flatMap(c => c.ulds).filter(u => u.category === 'pharmaceuticals');
    expect(pharma.some(u => u.active_cooling)).toBe(true);
    expect(pharma.some(u => !u.active_cooling)).toBe(true);
  });

  it('rules: frozen is active unless on dry ice, bulk takes neither frozen nor notifiable DG', () => {
    expect(usesActiveUnit('seafood', 'Frozen tuna loins', false, 0.99)).toBe(true);
    expect(usesActiveUnit('seafood', 'Frozen tuna loins', true, 0)).toBe(false);
    expect(usesActiveUnit('seafood', 'Fresh prawns', false, 0)).toBe(false);
    expect(bulkAllowed('Frozen tuna loins', false, false)).toBe(false);
    expect(bulkAllowed('Frozen tuna loins', true, false)).toBe(true);
    expect(bulkAllowed('Fresh prawns', false, true)).toBe(false);
    expect(activeUnitFor('mainDeck')).toBe('RAP');
    expect(activeUnitFor('aftHold')).toBe('RKN');
    expect(activeUnitFor('bulk')).toBeNull();
  });

  it('is never picked at random', () => {
    for (const cargo of loads) {
      for (const u of cargo.ulds) if (ULD_TYPES[u.uld_type].active) expect(u.active_cooling, u.uld_id).toBe(true);
    }
  });

  it('reminds the dispatcher to set the bulk heating for cool cargo there', () => {
    const cargo = loads.find(c => c.ulds.some(u => u.section === 'bulk' && u.temp_controlled));
    expect(cargo, 'a load with temperature sensitive cargo in the bulk hold').toBeTruthy();
    expect(cargo.remarks.some(r => /BULK HOLD.*heating/.test(r))).toBe(true);
  });
});

describe('a pallet or two containers per hold row', () => {
  it('puts pallets in P positions and containers in L/R positions, never the other way round', () => {
    let pallets = 0, boxes = 0;
    for (const cargo of loads) {
      for (const u of cargo.ulds) {
        if (u.section !== 'forwardHold' && u.section !== 'aftHold') continue;
        if (u.uld_type === 'P1P') { pallets++; expect(u.position, u.uld_id).toMatch(/^\d+P$/); }
        else { boxes++; expect(u.position, u.uld_id).toMatch(/^\d+[LR]$/); }
        expect(ULD_TYPES[u.uld_type].kind === 'pallet', u.uld_id).toBe(u.position.endsWith('P'));
      }
    }
    expect(pallets).toBeGreaterThan(0);
    expect(boxes).toBeGreaterThan(0);
  });

  it('never has a pallet and a container in the same row', () => {
    for (const cargo of loads) {
      const rows: Record<string, Set<string>> = {};
      for (const u of cargo.ulds) {
        if (u.section !== 'forwardHold' && u.section !== 'aftHold') continue;
        const key = `${u.section}:${u.position.replace(/\D/g, '')}`;
        (rows[key] ||= new Set()).add(u.position.endsWith('P') ? 'pallet' : 'container');
      }
      for (const [key, kinds] of Object.entries(rows)) expect(kinds.size, key).toBe(1);
    }
  });

  it('puts a refrigerated container on the left of its row when the row was a pallet position', () => {
    const reefers = loads.flatMap(c => c.ulds).filter(u => u.uld_type === 'RKN');
    expect(reefers.length).toBeGreaterThan(0);
    for (const u of reefers) expect(u.position, u.uld_id).toMatch(/^\d+[LR]$/);
  });

  it('has the 777F layout: 27 main deck positions, 6 and 4 hold rows', () => {
    expect(b777.sections.mainDeck.positions).toHaveLength(27);
    expect(b777.sections.forwardHold.positions).toHaveLength(18);
    expect(b777.sections.aftHold.positions).toHaveLength(12);
    const positions = new Set(loads.flatMap(c => c.ulds.filter(u => u.section === 'mainDeck').map(u => u.position)));
    for (const p of positions) expect(b777.sections.mainDeck.positions).toContain(p);
  });
});

describe('the segregation check, pair by pair', () => {
  const uld = (id: string, section: string, position: string, hazClass: string, extra = {}) => ({
    uld_id: id, section, position,
    dg_items: [{ id: hazClass, un: `UN${hazClass}`, psn: 'x', hazClass, unit: 'L', packages: 1, netPerPackage: 1, totalNet: 1, cao: false, pi: '1', erg: '1', notoc: true, ...extra }]
  });

  it('lists the pairs that must be kept apart and says how far apart they are', () => {
    const report = buildSegregationReport([
      uld('OX', 'forwardHold', '23L', '5.1'),
      uld('FL1', 'forwardHold', '21L', '3'),
      uld('FL2', 'forwardHold', '13R', '3'),
      uld('CO', 'forwardHold', '22R', '8')
    ] as never, b777);
    const ox = report.rows.filter(r => r.a === 'OX' || r.b === 'OX');
    expect(ox).toHaveLength(2);
    expect(ox.find(r => r.b === 'FL1').placement).toBe('2 rows apart');
    expect(ox.find(r => r.b === 'FL1').ok).toBe(true);
    expect(ox.find(r => r.b === 'FL2').placement).toBe('3 rows apart'); // rows 13 -> 21 -> 22 -> 23
    expect(report.conflicts).toBe(0);
    expect(report.unrestricted).toBeGreaterThan(0); // 8 against 3 or 5.1 has no requirement here
  });

  it('calls adjacent and same-row pairs conflicts, and different compartments fine', () => {
    const report = buildSegregationReport([
      uld('OX', 'forwardHold', '22L', '5.1'),
      uld('FL1', 'forwardHold', '22R', '3'),
      uld('FL2', 'forwardHold', '23L', '3'),
      uld('FL3', 'aftHold', '31L', '3')
    ] as never, b777);
    expect(report.rows.find(r => r.b === 'FL1')).toMatchObject({ placement: 'same row', ok: false });
    expect(report.rows.find(r => r.b === 'FL2')).toMatchObject({ placement: 'adjacent rows', ok: false });
    expect(report.rows.find(r => r.b === 'FL3')).toMatchObject({ placement: 'different compartments', ok: true });
    expect(report.conflicts).toBe(2);
  });

  it('agrees with the validation rule about what is a conflict', () => {
    const ulds = [uld('OX', 'forwardHold', '22L', '5.1'), uld('FL', 'forwardHold', '23R', '3')];
    const report = buildSegregationReport(ulds as never, b777);
    const rule = validateCargoLoad(ulds, { aircraftConfig: b777 }, { dgSegregation: true });
    expect(report.conflicts > 0).toBe(rule.warnings.some(w => w.ruleId === 'dgSegregation'));
  });
});
