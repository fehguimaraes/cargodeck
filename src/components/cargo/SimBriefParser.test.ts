import { describe, it, expect } from 'vitest';
import { parseSimBriefData, resolveAircraft } from './SimBriefParser';

// Trimmed from a real SimBrief OFP (custom 777F profile, kgs): only the technical fields that the
// parser reads, nothing from the account. SimBrief sends every number as a string.
// Real-world facts it pins down: the 777F is "B77L" with base_type "B77F"; est_tow = est_zfw +
// plan_takeoff; est_ldw = est_zfw + plan_landing; payload = cargo + the weight of the 4 "pax".
const REAL_OFP = {
  "params": {
    "units": "kgs"
  },
  "aircraft": {
    "icaocode": "B77L",
    "base_type": "B77F",
    "name": "B777-F"
  },
  "origin": {
    "icao_code": "UBBB"
  },
  "destination": {
    "icao_code": "EGSS"
  },
  "times": {
    "est_time_enroute": "19299"
  },
  "weights": {
    "oew": "144551",
    "pax_count": "4",
    "bag_count": "4",
    "pax_count_actual": "4",
    "bag_count_actual": "4",
    "pax_weight": "86.183",
    "bag_weight": "24.948",
    "freight_added": "103119",
    "cargo": "103219",
    "payload": "103564",
    "est_zfw": "248115",
    "max_zfw": "248115",
    "est_tow": "302815",
    "max_tow": "303337",
    "max_tow_struct": "347815",
    "tow_limit_code": "L",
    "est_ldw": "260294",
    "max_ldw": "260816",
    "est_ramp": "303133"
  },
  "fuel": {
    "taxi": "318",
    "plan_takeoff": "54700",
    "plan_ramp": "55018",
    "plan_landing": "12179"
  }
};

const ofp = (overrides = {}) => ({ ...REAL_OFP, ...overrides });

describe('parseSimBriefData with a real OFP', () => {
  it('reads the flight basics and maps the 777F (B77L) to the CargoDeck key', () => {
    const flight = parseSimBriefData(ofp());
    expect(flight).toMatchObject({
      origin: 'UBBB', destination: 'EGSS', aircraft_type: 'B77F', aircraft_name: 'B777-F', payload_unit: 'KG'
    });
    expect(flight.flight_time).toBe('19299'); // seconds, as a string
  });

  it('keeps the OFP payload as information', () => {
    expect(parseSimBriefData(ofp()).total_payload).toBe(103564);
  });

  it('takes the people on board out of the cargo ceiling', () => {
    const { payload_plan } = parseSimBriefData(ofp());
    const occupants = 4 * 86.183;
    // plan and ZFW coincide here (this OFP was planned at the ZFW limit)
    expect(payload_plan.candidates.plan).toBeCloseTo(103564 - occupants, 3);
    expect(payload_plan.candidates.zfw).toBeCloseTo(248115 - 144551 - occupants, 3);
  });

  it('derives the same TOW and LDW limits, which is how the landing-limited MTOW shows up', () => {
    const { payload_plan } = parseSimBriefData(ofp());
    // max_tow (303337) is already landing-limited: 260816 + 42521 trip fuel
    expect(payload_plan.candidates.tow).toBeCloseTo(payload_plan.candidates.ldw, 3);
    expect(payload_plan.candidates.tow).toBeCloseTo(303337 - 54700 - 144551 - 4 * 86.183, 3);
  });

  it("is capped by CargoDeck's own 777F limit, which is below this OFP's", () => {
    const { payload_plan } = parseSimBriefData(ofp());
    expect(payload_plan.ceiling).toBe(102000);
    expect(payload_plan.limiting).toBe('aircraft');
  });

  it('falls back to freight-only plans that only fill "cargo"', () => {
    const flight = parseSimBriefData(ofp({ weights: { oew: '144551', cargo: '80000', max_zfw: '248115' } }));
    expect(flight.total_payload).toBe(80000);
    expect(flight.payload_plan.ceiling).toBe(80000);
  });

  it('does not invent a payload when the OFP has none', () => {
    const flight = parseSimBriefData(ofp({ weights: { oew: '144551', payload: '0', max_zfw: '240000' } }));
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

describe('resolveAircraft', () => {
  it('maps SimBrief codes that differ from CargoDeck keys', () => {
    expect(resolveAircraft({ icaocode: 'B77L', base_type: 'B77F' })).toMatchObject({ type: 'B77F', supported: true });
  });

  it('uses the ICAO code directly when CargoDeck offers it', () => {
    expect(resolveAircraft({ icaocode: 'B77F' })).toMatchObject({ type: 'B77F', supported: true });
  });

  it('falls back to the base type', () => {
    expect(resolveAircraft({ icaocode: 'XXXX', base_type: 'B77F' })).toMatchObject({ type: 'B77F', supported: true });
  });

  it('treats an aircraft that is in the code but not listed as unsupported', () => {
    expect(resolveAircraft({ icaocode: 'B748' })).toEqual({ type: 'B77F', supported: false, requested: 'B748' });
    expect(resolveAircraft({ icaocode: 'XXXX', base_type: 'A333' }).supported).toBe(false);
  });

  it('reports an unknown aircraft instead of silently treating it as supported', () => {
    expect(resolveAircraft({ icaocode: 'A35F', base_type: 'A35F' })).toEqual({ type: 'B77F', supported: false, requested: 'A35F' });
    expect(resolveAircraft(undefined).supported).toBe(false);
  });

  it('warns the user when the aircraft is not supported', () => {
    const flight = parseSimBriefData(ofp({ aircraft: { icaocode: 'A35F', base_type: 'A35F', name: 'A350-F' } }));
    expect(flight.aircraft_type).toBe('B77F');
    expect(flight.payload_plan.messages.some(m => m.level === 'warning' && /A35F/.test(m.text))).toBe(true);
  });
});
