import { describe, it, expect } from 'vitest';
import { parseSimBriefData } from './SimBriefParser';

// SYNTHETIC OFP: field names follow a third-party model of the SimBrief JSON, values are made up
// (777F-like numbers, SimBrief sends numbers as strings). Replace with a real OFP once one is
// available, so this also guards the real field names and units.
const ofp = (overrides = {}) => ({
  general: { ofp_id: '1', flight_number: '8702', icao_airline: 'GTI', initial_altitude: '34000', costindex: '30' },
  origin: { icao_code: 'KJFK', name: 'John F Kennedy Intl' },
  destination: { icao_code: 'EDDF', name: 'Frankfurt Main' },
  aircraft: { icaocode: 'B77F', name: 'Boeing 777F' },
  params: { units: 'kgs' },
  times: { est_time_enroute: '27000', sched_out: '1700000000' },
  navlog: { fix: [{ ident: 'KJFK' }, { ident: 'EDDF' }] },
  weights: {
    oew: '144400', payload: '95000', cargo: '95000', est_zfw: '239400',
    max_zfw: '248115', est_tow: '330000', max_tow: '347815', est_ldw: '260000', max_ldw: '260816'
  },
  fuel: { plan_takeoff: '91000', plan_landing: '21000' },
  ...overrides
});

describe('parseSimBriefData', () => {
  it('reads the flight basics', () => {
    const flight = parseSimBriefData(ofp());
    expect(flight).toMatchObject({
      origin: 'KJFK', destination: 'EDDF', aircraft_type: 'B77F', payload_unit: 'KG', route: 'KJFK EDDF'
    });
  });

  it('keeps the planned payload and derives the ceiling from it and the limits', () => {
    const flight = parseSimBriefData(ofp());
    expect(flight.total_payload).toBe(95000);
    // ZFW: 248115 - 144400 = 103715, TOW: 347815 - 91000 - 144400 = 112415, LDW: 260816 - 21000 - 144400 = 95416
    expect(flight.payload_plan.candidates).toMatchObject({ plan: 95000, zfw: 103715, tow: 112415, ldw: 95416 });
    expect(flight.payload_plan.ceiling).toBe(95000);
    expect(flight.payload_plan.limiting).toBe('plan');
  });

  it('falls back to freight-only plans that only fill "cargo"', () => {
    const flight = parseSimBriefData(ofp({ weights: { oew: '144400', cargo: '80000', max_zfw: '248115' } }));
    expect(flight.total_payload).toBe(80000);
    expect(flight.payload_plan.ceiling).toBe(80000);
  });

  it('does not invent a payload when the OFP has none', () => {
    const flight = parseSimBriefData(ofp({ weights: { oew: '144400', payload: '0', max_zfw: '240000' } }));
    expect(flight.total_payload).toBe(0);
    expect(flight.payload_plan.limiting).toBe('zfw');
    expect(flight.payload_plan.messages.some(m => m.level === 'warning')).toBe(true);
  });

  it('works in pounds', () => {
    const flight = parseSimBriefData(ofp({
      params: { units: 'lbs' },
      weights: { oew: '318000', payload: '200000', max_zfw: '546000' }
    }));
    expect(flight.payload_unit).toBe('LBS');
    expect(flight.payload_plan.unit).toBe('LBS');
    expect(flight.payload_plan.ceiling).toBe(200000);
  });

  it('falls back to the aircraft maximum when the OFP has no weights at all', () => {
    const flight = parseSimBriefData(ofp({ weights: {}, fuel: {} }));
    expect(flight.payload_plan.source).toBe('aircraft');
    expect(flight.payload_plan.ceiling).toBe(102000);
  });
});
