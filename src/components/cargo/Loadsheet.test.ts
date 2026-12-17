import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { getAircraftConfig } from './AircraftData';
import { buildLoadsheet } from './Loadsheet';
import { renderLoadsheet } from './TextDocuments';

const config = getAircraftConfig('B77F');
const load = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 70000, payloadUnit: 'KG', seed: 'CD10-LOADSHEET' });
const flight = (unit = 'KG', extra = {}) => ({
  flight_number: 'GTI854', aircraft_type: 'B77F', origin: 'ZSAM', destination: 'PANC', registration: 'N712GT', payload_unit: unit,
  weights_plan: { oew: 144552, occupants: 0, max_zfw: 248115, max_tow: 347815, max_ldw: 260815, taxi: 1000, ramp: 90000, takeoff: 89000, landing: 20000, ...extra }
});
const doc = (f, cargoData = load, status = 'PLANNING') => renderLoadsheet({ flightData: f, cargoData, manifestNumber: 'CGO-TEST', unit: f.payload_unit || 'KG', status, now: new Date(Date.UTC(2026, 11, 9, 12, 0)) });

describe('loadsheet', () => {
  it('adds the weights up: ZFW + takeoff fuel = TOW, ZFW + landing fuel = LW', () => {
    const s = buildLoadsheet(flight(), load.ulds, config)!;
    const cargo = load.ulds.reduce((n, u) => n + u.weight, 0);
    const [zfw, tow, ldw] = s.lines;
    expect(zfw.kg).toBeCloseTo(144552 + cargo, 5);
    expect(tow.kg).toBeCloseTo(zfw.kg + 89000, 5);
    expect(ldw.kg).toBeCloseTo(zfw.kg + 20000, 5);
    expect(s.fuel.burn).toBe(69000);
    expect(tow.margin).toBeCloseTo(347815 - tow.kg, 5);
  });
  it('lists the weight of each compartment and it adds up to the cargo', () => {
    const s = buildLoadsheet(flight(), load.ulds, config)!;
    expect(s.compartments.map(c => c.key)).toEqual(Object.keys(config.sections));
    expect(s.compartments.reduce((n, c) => n + c.kg, 0)).toBe(s.cargo);
    expect(s.compartments.reduce((n, c) => n + c.ulds, 0)).toBe(load.ulds.length);
    const text = doc(flight());
    expect(text).toContain('LOAD BY COMPARTMENT');
    expect(text).toContain('MAIN DECK');
  });
  it('flags a compartment over its limit', () => {
    const heavy = [{ section: 'bulk', weight: 3500 }];
    const s = buildLoadsheet(flight(), heavy, config)!;
    expect(s.warnings.join()).toMatch(/BULK CARGO OVER LIMIT BY 576 KG/);
  });
  it('flags a weight over its limit', () => {
    const s = buildLoadsheet(flight('KG', { max_tow: 200000 }), load.ulds, config)!;
    expect(s.lines[1].over).toBe(true);
    expect(s.warnings.join()).toMatch(/TOW OVER MTOW/);
    expect(buildLoadsheet(flight(), load.ulds, config)!.warnings).toEqual([]);
  });
  it('reads an OFP in pounds', () => {
    const s = buildLoadsheet(flight('LBS', { oew: 318671, max_tow: 766800, takeoff: 196211, landing: 44092 }), load.ulds, config)!;
    expect(Math.abs(s.oew - 144552)).toBeLessThan(10);
    expect(Math.abs(s.fuel.takeoff - 89000)).toBeLessThan(10);
  });
  it('has no loadsheet for a flight without OFP weights, and says so', () => {
    expect(buildLoadsheet({ aircraft_type: 'B77F' }, load.ulds, config)).toBeNull();
    expect(doc({ ...flight(), weights_plan: undefined })).toContain('NO LOADSHEET');
  });
  it('says the fuel CG is missing for an aircraft with no measured table', () => {
    const text = doc({ ...flight(), aircraft_type: 'B748' });
    expect(text).toContain('TOW CG');
    expect(text).toContain('N/A');
    expect(text).toContain('NO MEASURED FUEL DATA');
    expect(buildLoadsheet(flight(), load.ulds, { ...config, fuelCg: undefined })!.cg.tow).toBeNull();
  });
  it('gives TOW and LW CG for the 777F from the PMDG fuel table', () => {
    const s = buildLoadsheet(flight(), load.ulds, config)!;
    expect(s.cg.tow).not.toBeNull();
    expect(s.cg.lw).not.toBeNull();
    const text = doc(flight());
    expect(text).not.toContain('NO MEASURED FUEL DATA');
    expect(text).toMatch(/TOW CG +\d+\.\d/);
  });
  it('is PRELIM until the loading is complete, then FINAL', () => {
    expect(doc(flight())).toContain('STATUS PRELIM');
    expect(doc(flight(), load, 'LOADING COMPLETE')).toContain('STATUS FINAL');
  });
  it('prints the edition and what was revised once the plan is issued', () => {
    const base = { flightData: flight(), cargoData: load, manifestNumber: 'CGO-TEST', unit: 'KG', status: 'LOADING', now: new Date(Date.UTC(2026, 11, 9, 12, 0)) };
    expect(renderLoadsheet(base)).not.toContain('EDNO');
    const first = renderLoadsheet({ ...base, loadsheetEdition: { edition: 1, revised: [] } });
    expect(first).toContain('EDNO 1  STATUS PRELIM');
    expect(first).not.toContain('REVISED');
    const second = renderLoadsheet({ ...base, loadsheetEdition: { edition: 2, revised: ['FUEL', 'LIMITS'] } });
    expect(second).toContain('EDNO 2');
    expect(second).toContain('REVISED: FUEL, LIMITS');
    for (const line of second.split('\n')) expect(line.length).toBeLessThanOrEqual(80);
  });
  it('stays in 80 columns of ASCII, in both units', () => {
    for (const f of [flight(), flight('LBS')]) {
      const text = doc(f);
      for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(80);
      expect(/^[\x20-\x7e\n]*$/.test(text)).toBe(true);
    }
  });
});

describe('loadsheet temperature remarks', () => {
  const unit = (uld_id: string, section: string, temp_requirement: string) =>
    ({ uld_id, section, position: uld_id, temp_requirement, weight: 1000, dg_items: [] });
  const withUlds = (ulds: any[]) => doc(flight(), { ...load, ulds });

  it('suggests a setting per compartment that needs one', () => {
    const text = withUlds([unit('AAA1', 'forwardHold', '+2°C to +8°C')]);
    expect(text).toContain('RMKS');
    expect(text).toContain('FORWARD LOWER HOLD: SET +6C (CARGO NEEDS +4/+8C)');
  });

  it('puts a conflict in the remarks and in the warnings', () => {
    const text = withUlds([unit('AAA1', 'mainDeck', '+2°C to +8°C'), unit('BBB2', 'mainDeck', '+15°C to +25°C')]);
    expect(text).toContain('TEMP CONFLICT');
    expect(text).toContain('*** TEMPERATURE CONFLICT IN MAIN DECK ***');
  });

  it('says cargo with its own cooling is not affected by the setting', () => {
    const text = withUlds([unit('AAA1', 'aftHold', '0°C to +4°C')]);
    expect(text).toContain('CARRY THEIR OWN COOLING');
    expect(text).not.toContain('SET ');
  });

  it('has no remarks when nothing is temperature controlled', () => {
    expect(withUlds([{ uld_id: 'AAA1', section: 'mainDeck', position: 'AL', weight: 1000, dg_items: [] }])).not.toContain('RMKS');
  });
});
