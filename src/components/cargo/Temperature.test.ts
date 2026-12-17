import { describe, it, expect } from 'vitest';
import { parseRange, airRange, needsOwnCooling, uldAirRange, compartmentTemps, formatRange } from './Temperature';
import { generateCargoLoad } from './CargoGenerator';
import { DATA_VERSION } from './Random';
import { AIRCRAFT_CONFIGS } from './AircraftData';
import { validateCargoLoad } from './ValidationEngine';

const config = AIRCRAFT_CONFIGS.B77F;
const unit = (uld_id: string, section: string, temp_requirement: string | null, extra = {}) =>
  ({ uld_id, section, position: uld_id, temp_requirement, dg_items: [], ...extra });
const COOL = '+2°C to +8°C';
const ANIMALS = '+15°C to +25°C';

describe('temperature ranges', () => {
  it('reads the ranges the data uses', () => {
    expect(parseRange(COOL)).toEqual({ min: 2, max: 8 });
    expect(parseRange('-18°C to +4°C')).toEqual({ min: -18, max: 4 });
    expect(parseRange('-18°C or below')).toEqual({ min: -Infinity, max: -18 });
    expect(parseRange(null)).toBeNull();
  });

  it('cuts the range at the +4 C the air conditioning cannot go below', () => {
    expect(airRange(COOL)).toEqual({ min: 4, max: 8 });
    expect(airRange(ANIMALS)).toEqual({ min: 15, max: 25 });
  });

  it('leaves out what needs +4 C or less: that cargo carries its own cooling', () => {
    for (const r of ['0°C to +4°C', '0°C to +2°C', '-18°C or below']) {
      expect(airRange(r)).toBeNull();
      expect(needsOwnCooling(r)).toBe(true);
    }
    expect(needsOwnCooling(COOL)).toBe(false);
  });

  it('does not count active units or dry ice as depending on the air', () => {
    expect(uldAirRange(unit('A', 'mainDeck', COOL))).not.toBeNull();
    expect(uldAirRange(unit('A', 'mainDeck', COOL, { active_cooling: true }))).toBeNull();
    expect(uldAirRange(unit('A', 'mainDeck', COOL, { dg_items: [{ un: 'UN1845', totalNet: 20 }] }))).toBeNull();
  });
});

describe('compartment temperatures', () => {
  const find = (ulds: any[], key: string) => compartmentTemps(ulds, config).find(t => t.key === key)!;

  it('sets the middle of the range for one kind of cargo', () => {
    const t = find([unit('A', 'forwardHold', COOL)], 'forwardHold');
    expect(t.conflict).toBe(false);
    expect(t.setpoint).toBe(6);
    expect(formatRange(t.range!)).toBe('+4/+8C');
  });

  it('flags cool-chain cargo and live animals in the same compartment', () => {
    const t = find([unit('A', 'mainDeck', COOL), unit('B', 'mainDeck', ANIMALS)], 'mainDeck');
    expect(t.conflict).toBe(true);
    expect(t.setpoint).toBeNull();
  });

  it('is fine when they are in different compartments', () => {
    const ulds = [unit('A', 'forwardHold', COOL), unit('B', 'aftHold', ANIMALS)];
    expect(compartmentTemps(ulds, config).some(t => t.conflict)).toBe(false);
    expect(find(ulds, 'aftHold').setpoint).toBe(20);
  });

  it('does not let cargo with its own cooling conflict with anything', () => {
    const ulds = [unit('A', 'mainDeck', '0°C to +4°C'), unit('B', 'mainDeck', ANIMALS), unit('C', 'mainDeck', COOL, { active_cooling: true })];
    const t = find(ulds, 'mainDeck');
    expect(t.conflict).toBe(false);
    expect(t.ownCooling).toBe(2);
  });

  it('raises a validation caution for a conflict', () => {
    const res = validateCargoLoad([unit('A', 'mainDeck', COOL), unit('B', 'mainDeck', ANIMALS)] as any, { aircraftConfig: config } as any);
    expect(res.warnings.some((w: any) => w.ruleId === 'compartmentTemperature')).toBe(true);
  });
});

describe('generated loads', () => {
  it('never put cargo needing different temperatures in one compartment', () => {
    for (let i = 0; i < 80; i++) {
      const load = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 90000, payloadUnit: 'KG', origin: 'ZGGG', destination: 'KMEM', seed: `CD${DATA_VERSION}-TEMP${1000 + i}` });
      expect(compartmentTemps(load.ulds, config).filter(t => t.conflict), `seed TEMP${1000 + i}`).toEqual([]);
    }
  });

  it('give every unit below +4 C its own cooling', () => {
    for (let i = 0; i < 80; i++) {
      const load = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 90000, payloadUnit: 'KG', origin: 'ZGGG', destination: 'KMEM', seed: `CD${DATA_VERSION}-COLD${1000 + i}` });
      for (const u of load.ulds.filter((x: any) => /frozen/i.test(x.cargo_description))) {
        const ice = (u.dg_items || []).some((l: any) => l.un === 'UN1845');
        expect(ice || u.active_cooling, `${u.uld_id} ${u.cargo_description}`).toBe(true);
      }
    }
  });
});
