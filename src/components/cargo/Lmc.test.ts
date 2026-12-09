import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { getAircraftConfig } from './AircraftData';
import { buildLoadingScript } from './Events';
import { buildLmc, LMC_WEIGHT_LIMIT } from './Lmc';
import { renderLmc, renderManifest, renderNotoc } from './TextDocuments';

const config = getAircraftConfig('B77F');
const ctx = { aircraftType: 'B77F', operator: 'BOX', origin: 'KJFK', destination: 'EGLL' };
const flightData = { flight_number: 'BOX123', aircraft_type: 'B77F', departure_airport: 'KJFK', arrival_airport: 'EGLL', date: '2026-01-01' };
const runs = Array.from({ length: 40 }, (_, i) => {
  const l = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 70000, payloadUnit: 'KG', operator: 'BOX', seed: `CD9-LMC${String(i).padStart(4, '0')}` });
  const s = buildLoadingScript(l.ulds, ctx, l.seed);
  return { l, s, lmc: buildLmc(l.ulds, s.events, 1e9, config) };
});

describe('LMC', () => {
  it('is null until something has happened', () => {
    const { l, s } = runs.find(r => r.s.events.length > 0);
    expect(buildLmc(l.ulds, s.events, 0, config)).toBeNull();
  });
  it('is null when there are no events', () => {
    const r = runs.find(r => r.s.events.length === 0);
    expect(r.lmc).toBeNull();
  });
  it('weight delta matches the events and decides the release', () => {
    for (const { s, lmc } of runs.filter(r => r.lmc)) {
      const net = s.events.reduce((n, e) => n + (e.to - e.from), 0);
      expect(lmc.weightDelta).toBeCloseTo(net, 5);
      expect(lmc.weightOverLimit).toBe(Math.abs(net) > LMC_WEIGHT_LIMIT);
      if (lmc.weightOverLimit || lmc.cgOverLimit || lmc.cgOutsideLimits) expect(lmc.releaseRequired).toBe(true);
      else expect(lmc.releaseRequired).toBe(false);
    }
  });
  it('renders within 80 columns, in ASCII', () => {
    const run = runs.find(r => r.lmc);
    const input = { flightData, cargoData: { ...run.l, ulds: run.l.ulds }, manifestNumber: 'M1', unit: 'KG', lmc: run.lmc };
    for (const text of [renderLmc(input), renderManifest(input), renderNotoc(input)]) {
      for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(80);
      expect(/^[\x20-\x7e\n]*$/.test(text)).toBe(true);
    }
    expect(renderLmc(input)).toContain('LAST MINUTE CHANGE');
    expect(renderManifest(input)).toContain('LMC ISSUED');
  });
  it('asks for a revised NOTOC when a live animal or perishable changes', () => {
    const hit = runs.find(r => r.lmc && r.s.events.some(e => e.special && !e.dg));
    if (hit) expect(hit.lmc.notocRevision).toBe(true);
  });
});
