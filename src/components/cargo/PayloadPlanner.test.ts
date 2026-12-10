import { describe, it, expect } from 'vitest';
import { deriveCeiling, aircraftPlan, targetPayload, AUTO_LOAD_FACTOR } from './PayloadPlanner';
import { AIRCRAFT_CONFIGS } from './AircraftData';

// Round numbers on purpose: OEW 150, planned 100, limits chosen so each one can be the tightest.
const base = {
  oew: 150000,
  planned_payload: 100000,
  max_zfw: 260000,       // allows 110000
  max_tow: 350000,       // with 80000 takeoff fuel allows 120000
  max_ldw: 270000,       // with 20000 landing fuel allows 100000... overridden per test
  plan_takeoff: 80000,
  plan_landing: 20000
};

describe('deriveCeiling', () => {
  it('uses the planned payload when it is the tightest', () => {
    const plan = deriveCeiling({ ...base, max_ldw: 300000 }, 'KG');
    expect(plan.ceiling).toBe(100000);
    expect(plan.limiting).toBe('plan');
    expect(plan.source).toBe('simbrief');
  });

  it('is limited by max ZFW when the plan asks for more than it allows', () => {
    const plan = deriveCeiling({ ...base, planned_payload: 115000, max_ldw: 300000 }, 'KG');
    expect(plan.ceiling).toBe(110000);
    expect(plan.limiting).toBe('zfw');
    expect(plan.messages.some(m => m.level === 'warning' && /max zero-fuel weight/.test(m.text))).toBe(true);
  });

  it('is limited by max TOW once the takeoff fuel is on board', () => {
    const plan = deriveCeiling({ ...base, planned_payload: 125000, max_zfw: 300000, max_tow: 345000, max_ldw: 400000 }, 'KG');
    expect(plan.candidates.tow).toBe(115000); // 345000 - 80000 - 150000
    expect(plan.ceiling).toBe(115000);
    expect(plan.limiting).toBe('tow');
  });

  it('is limited by max LDW once the landing fuel is on board', () => {
    const plan = deriveCeiling({ ...base, planned_payload: 105000, max_zfw: 300000, max_tow: 500000, max_ldw: 265000 }, 'KG');
    expect(plan.candidates.ldw).toBe(95000); // 265000 - 20000 - 150000
    expect(plan.ceiling).toBe(95000);
    expect(plan.limiting).toBe('ldw');
  });

  it('is limited by the aircraft data when that is the tightest', () => {
    const plan = deriveCeiling({ ...base, max_ldw: 400000, aircraft_max: 90000 }, 'KG');
    expect(plan.ceiling).toBe(90000);
    expect(plan.limiting).toBe('aircraft');
  });

  it('tells the user to replan when the limits would allow much more than the plan', () => {
    const plan = deriveCeiling({ ...base, planned_payload: 60000, max_ldw: 300000 }, 'KG');
    expect(plan.ceiling).toBe(60000);
    expect(plan.messages).toEqual([expect.objectContaining({ level: 'info', text: expect.stringMatching(/Replan with more payload/) })]);
  });

  it('stays quiet when the plan is close to the limit', () => {
    expect(deriveCeiling({ ...base, planned_payload: 108000, max_ldw: 300000 }, 'KG').messages).toEqual([]);
  });

  it('warns when the OFP has no payload and falls back to the limits', () => {
    const plan = deriveCeiling({ ...base, planned_payload: 0, max_ldw: 300000 }, 'KG');
    expect(plan.ceiling).toBe(110000);
    expect(plan.limiting).toBe('zfw');
    expect(plan.messages[0]).toMatchObject({ level: 'warning' });
    expect(plan.messages[0].text).toMatch(/empty aircraft/);
  });

  it('ignores limits it cannot compute instead of treating them as zero', () => {
    const plan = deriveCeiling({ planned_payload: 80000, max_zfw: 260000 }, 'KG'); // no oew: zfw unusable
    expect(plan.candidates).toEqual({ plan: 80000 });
    expect(plan.ceiling).toBe(80000);
  });

  it('returns null when there is nothing to go on', () => {
    expect(deriveCeiling({}, 'KG')).toBeNull();
    expect(deriveCeiling({ planned_payload: NaN, oew: 0 }, 'KG')).toBeNull();
    // the aircraft limit alone is not information about the flight
    expect(deriveCeiling({ aircraft_max: 102000 }, 'KG')).toBeNull();
  });

  it('never returns a negative ceiling', () => {
    const plan = deriveCeiling({ oew: 150000, max_zfw: 140000 }, 'KG');
    expect(plan.ceiling).toBe(0);
  });

  it('reports the unit it was given', () => {
    expect(deriveCeiling({ planned_payload: 200000 }, 'LBS').unit).toBe('LBS');
  });
});

describe('deriveCeiling: real-world details', () => {
  it('reports the real limit when the plan was made at that limit', () => {
    // planned payload equals max ZFW - OEW, as with a "full load" plan
    const plan = deriveCeiling({ oew: 150000, planned_payload: 100000, max_zfw: 250000 }, 'KG');
    expect(plan.limiting).toBe('zfw');
  });

  it('reports landing weight when the landing-limited MTOW and the LDW limit coincide', () => {
    const plan = deriveCeiling({
      oew: 150000, max_ldw: 260000, plan_landing: 10000, max_tow: 300000, plan_takeoff: 40000
    }, 'KG');
    expect(plan.candidates.ldw).toBe(100000);
    expect(plan.candidates.tow).toBe(110000);
    expect(plan.limiting).toBe('ldw');
    const tied = deriveCeiling({
      oew: 150000, max_ldw: 260000, plan_landing: 10000, max_tow: 280000, plan_takeoff: 30000
    }, 'KG');
    expect(tied.candidates.tow).toBe(tied.candidates.ldw);
    expect(tied.limiting).toBe('ldw');
  });

  it('takes the people on board out of the cargo ceiling but not out of the aircraft limit', () => {
    const plan = deriveCeiling({
      oew: 150000, planned_payload: 100500, max_zfw: 260000, occupants: 500, aircraft_max: 95000
    }, 'KG');
    expect(plan.candidates).toMatchObject({ plan: 100000, zfw: 109500, aircraft: 95000 });
  });
});

describe('aircraftPlan', () => {
  it('uses the aircraft maximum payload', () => {
    const plan = aircraftPlan(AIRCRAFT_CONFIGS['B77F'], 'KG');
    expect(plan.ceiling).toBe(AIRCRAFT_CONFIGS['B77F'].maxPayload);
    expect(plan.source).toBe('aircraft');
  });

  it('converts to pounds', () => {
    const plan = aircraftPlan(AIRCRAFT_CONFIGS['B77F'], 'LBS');
    expect(plan.ceiling).toBe(Math.floor(AIRCRAFT_CONFIGS['B77F'].maxPayload * 2.20462));
  });

  it('copes with an unknown aircraft', () => {
    expect(aircraftPlan(undefined, 'KG').ceiling).toBe(0);
  });
});

describe('targetPayload', () => {
  const plan = deriveCeiling({ planned_payload: 100000 }, 'KG');

  it('max loads the whole ceiling', () => {
    expect(targetPayload(plan, 'max')).toBe(100000);
  });

  it('auto stays within the load factor range and never above the ceiling', () => {
    expect(targetPayload(plan, 'auto', null, () => 0)).toBe(100000 * AUTO_LOAD_FACTOR.min);
    expect(targetPayload(plan, 'auto', null, () => 0.999999)).toBeLessThanOrEqual(100000 * AUTO_LOAD_FACTOR.max);
    for (let i = 0; i < 200; i++) {
      const value = targetPayload(plan, 'auto');
      expect(value).toBeGreaterThanOrEqual(100000 * AUTO_LOAD_FACTOR.min);
      expect(value).toBeLessThan(100000);
    }
  });

  it('auto is reproducible with a seeded random source', () => {
    expect(targetPayload(plan, 'auto', null, () => 0.5)).toBe(targetPayload(plan, 'auto', null, () => 0.5));
  });

  it('manual uses the typed weight but never goes above the ceiling', () => {
    expect(targetPayload(plan, 'manual', 70000)).toBe(70000);
    expect(targetPayload(plan, 'manual', 150000)).toBe(100000);
  });

  it('manual falls back to auto when the value is not usable', () => {
    for (const bad of [null, NaN, 0, -5]) {
      const value = targetPayload(plan, 'manual', bad, () => 0);
      expect(value).toBe(100000 * AUTO_LOAD_FACTOR.min);
    }
  });
});
