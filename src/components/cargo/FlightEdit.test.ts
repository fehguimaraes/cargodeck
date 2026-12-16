import { describe, it, expect } from 'vitest';
import { fieldsFromFlight, applyFields, convertFields, hasWeights, EMPTY_FIELDS } from './FlightEdit';
import { parseSimBriefData } from './SimBriefParser';
import { diffWeights, firstEdition, reviseEdition } from './LoadsheetEdition';

const ofp = {
  general: { icao_airline: 'GTI', flight_number: '854', route: 'DCT', initial_altitude: '31100', costindex: '30' },
  origin: { icao_code: 'ZSAM', name: 'Xiamen' }, destination: { icao_code: 'PANC', name: 'Anchorage' },
  aircraft: { icaocode: 'B77L', reg: 'N712GT' },
  weights: { oew: '144552', max_zfw: '248115', max_tow: '347815', max_ldw: '260815', payload: '70000', pax_count: '0', pax_weight: '0' },
  fuel: { taxi: '1000', plan_ramp: '90000', plan_takeoff: '89000', plan_landing: '20000' },
  times: { est_time_enroute: '36000', sched_out: '1700000000' }, params: { units: 'kgs' }, navlog: {}
};
const flight = parseSimBriefData(ofp);

describe('flight form', () => {
  it('shows the OFP numbers as ramp, taxi and trip burn', () => {
    const f = fieldsFromFlight(flight);
    expect([f.oew, f.ramp, f.taxi, f.trip]).toEqual(['144552', '90000', '1000', '69000']);
    expect(f.origin).toBe('ZSAM');
  });
  it('applying the unchanged form gives back the same weights and ceiling', () => {
    const back = applyFields(fieldsFromFlight(flight), flight);
    expect(back.weights_plan).toEqual(flight.weights_plan);
    expect(back.payload_plan.ceiling).toBe(flight.payload_plan.ceiling);
    expect(back.route).toBe(flight.route);
    expect(back.origin_name).toBe('Xiamen');
  });
  it('typed fuel changes takeoff and landing fuel and the ceiling', () => {
    const f = { ...fieldsFromFlight(flight), ramp: '150000', trip: '60000' };
    const back = applyFields(f, flight);
    expect(back.weights_plan.takeoff).toBe(149000);
    expect(back.weights_plan.landing).toBe(89000);
    // more fuel leaves less for cargo under the takeoff weight limit
    expect(back.payload_plan.ceiling).toBeLessThan(flight.payload_plan.ceiling);
  });
  it('a new route drops the old route text and names', () => {
    const back = applyFields({ ...fieldsFromFlight(flight), destination: 'RJAA' }, flight);
    expect(back.route).toBe('');
    expect(back.destination_name).toBe('');
    expect(back.origin_name).toBe('Xiamen');
  });
  it('a hand-typed flight with no weights has no loadsheet numbers and uses the aircraft ceiling', () => {
    const f = { ...EMPTY_FIELDS, origin: 'KJFK', destination: 'EDDF' };
    expect(hasWeights(f)).toBe(false);
    const back = applyFields(f);
    expect(back.weights_plan).toBeUndefined();
    expect(back.payload_plan.source).not.toBe('simbrief');
  });
  it('a typed flight with weights does not blame an OFP for having no payload', () => {
    const back = applyFields({ ...fieldsFromFlight(flight), flight_number: 'X1' }, { ...flight, total_payload: 0 });
    expect(back.payload_plan.messages.some(m => /OFP has no payload/.test(m.text))).toBe(false);
    expect(back.payload_plan.messages.some(m => /weights and fuel of the flight/.test(m.text))).toBe(true);
  });
  it('converts every number when the unit changes', () => {
    const lbs = convertFields(fieldsFromFlight(flight), 'LBS');
    expect(lbs.payload_unit).toBe('LBS');
    expect(Math.abs(Number(lbs.oew) - 144552 * 2.20462)).toBeLessThan(5);
    expect(convertFields(lbs, 'KG').ramp).toBe('90000');
  });
});

describe('loadsheet editions', () => {
  const plan = flight.weights_plan;
  it('starts at 1 and stays when nothing changed', () => {
    const s = firstEdition(plan)!;
    expect(s.edition).toBe(1);
    expect(reviseEdition(s, { ...plan })).toBe(s);
  });
  it('a fuel change is the next edition and says what was revised', () => {
    const s = reviseEdition(firstEdition(plan), { ...plan, ramp: 95000, takeoff: 94000, landing: 25000 })!;
    expect(s.edition).toBe(2);
    expect(s.revised).toEqual(['FUEL']);
  });
  it('lists every group that changed, and each change is a new edition', () => {
    const a = reviseEdition(firstEdition(plan), { ...plan, max_tow: 340000, oew: 145000 })!;
    expect(a.revised).toEqual(['LIMITS', 'OEW']);
    const b = reviseEdition(a, { ...a.basis, taxi: 1500 })!;
    expect(b.edition).toBe(3);
    expect(diffWeights(plan, plan)).toEqual([]);
  });
  it('has no editions before the plan is issued', () => {
    expect(reviseEdition(null, plan)).toBeNull();
    expect(firstEdition(undefined)).toBeNull();
  });
});
