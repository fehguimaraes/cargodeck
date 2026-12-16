import { describe, it, expect } from 'vitest';
import { serializeSession, restoreSession, SESSION_VERSION } from './Session';
import { generateCargoLoad } from './CargoGenerator';
import { buildLoadingScript } from './Events';
import { issuePlan, beginLoading, elapsedAt, initialFlow } from './LoadingFlow';

const flightData = { aircraft_type: 'B77F', origin: 'ZSAM', destination: 'PANC', payload_unit: 'KG' };
const cargo = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 60000, payloadUnit: 'KG', seed: 'CD11-SESSION1' });
const script = buildLoadingScript(cargo.ulds, { aircraftType: 'B77F', operator: 'BOX', origin: 'ZSAM', destination: 'PANC', useRealWorldCompanies: true }, cargo.seed, 'random');
const base = { flightData, plannedCargo: cargo, manifestNumber: 'CGO-1', config: { displayUnit: 'KG', seed: '' }, selectedScenario: null, selectedPreset: null, flow: initialFlow(), loadingScript: null };

describe('session', () => {
  it('round-trips the planning state', () => {
    const back = restoreSession(serializeSession(base, 1000), 2000)!;
    expect(back.plannedCargo.ulds.length).toBe(cargo.ulds.length);
    expect(back.flightData.origin).toBe('ZSAM');
    expect(back.flow.phase).toBe('planning');
  });
  it('brings a running loading back paused where it had got to', () => {
    const flow = { ...beginLoading(issuePlan(initialFlow()), 1000), speed: 10 };
    const state = { ...base, flow, loadingScript: script };
    const back = restoreSession(serializeSession(state, 61000), 500000)!;
    expect(back.flow.phase).toBe('loading');
    expect(back.flow.speed).toBe(0);
    expect(elapsedAt(back.flow, 900000)).toBeCloseTo(elapsedAt(flow, 61000), 6);
  });
  it('keeps the events of the loading script', () => {
    const back = restoreSession(serializeSession({ ...base, flow: issuePlan(initialFlow()), loadingScript: script }, 1), 2)!;
    expect(back.loadingScript!.events.length).toBe(script.events.length);
    expect(back.flow.phase).toBe('issued');
  });
  it('falls back to planning when the script is missing', () => {
    const flow = issuePlan(initialFlow());
    expect(restoreSession(serializeSession({ ...base, flow }, 1), 2)!.flow.phase).toBe('planning');
  });
  it('drops a broken, empty or foreign session', () => {
    expect(restoreSession(null, 1)).toBeNull();
    expect(restoreSession('not json', 1)).toBeNull();
    expect(restoreSession(JSON.stringify({ version: SESSION_VERSION + 1, state: base }), 1)).toBeNull();
    expect(restoreSession(serializeSession({ ...base, flightData: null }, 1), 2)).toBeNull();
  });
  it('keeps a flight with no load yet', () => {
    const back = restoreSession(serializeSession({ ...base, plannedCargo: null }, 1), 2)!;
    expect(back.plannedCargo).toBeNull();
    expect(back.flightData.aircraft_type).toBe('B77F');
  });
  it('keeps the Loadsheet edition once the plan is issued, and drops it back in planning', () => {
    const edition = { edition: 2, basis: { ramp: 90000 }, revised: ['FUEL'] };
    const issued = { ...base, flow: issuePlan(initialFlow()), loadingScript: script, loadsheetEdition: edition };
    expect(restoreSession(serializeSession(issued, 1), 2)!.loadsheetEdition).toEqual(edition);
    expect(restoreSession(serializeSession({ ...base, loadsheetEdition: edition }, 1), 2)!.loadsheetEdition).toBeNull();
  });
});
