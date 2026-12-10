import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { getAircraftConfig } from './AircraftData';
import { buildLoadingScript, uldsAt, totalAt } from './Events';
import { stateAt } from './Loading';

const config = getAircraftConfig('B77F');
const ctx = { aircraftType: 'B77F', operator: 'BOX', origin: 'KJFK', destination: 'EGLL' };
const load = (seed: string, payload = 70000) => generateCargoLoad({ aircraftType: 'B77F', totalPayload: payload, payloadUnit: 'KG', operator: 'BOX', seed });
const scripts = Array.from({ length: 40 }, (_, i) => {
  const l = load(`CD9-EVENTS${String(i).padStart(2, '0')}`);
  return { l, s: buildLoadingScript(l.ulds, ctx, l.seed) };
});

describe('loading events', () => {
  it('can be switched off', () => {
    const l = load('CD9-EVENTSOFF');
    expect(buildLoadingScript(l.ulds, ctx, l.seed, 'none').events).toHaveLength(0);
  });
  it('is the same for the same load and seed, and differs between seeds', () => {
    const l = load('CD9-EVENTSAAA');
    expect(buildLoadingScript(l.ulds, ctx, l.seed)).toEqual(buildLoadingScript(l.ulds, ctx, l.seed));
    const counts = new Set(scripts.map(x => x.s.events.map(e => e.type).join()));
    expect(counts.size).toBeGreaterThan(3);
  });
  it('gives none to three events, and sometimes none', () => {
    const counts = scripts.map(x => x.s.events.length);
    expect(Math.max(...counts)).toBeLessThanOrEqual(3);
    expect(counts.some(c => c === 0)).toBe(true);
    expect(counts.some(c => c >= 2)).toBe(true);
  });
  it('uses all three kinds across many loadings', () => {
    const kinds = new Set(scripts.flatMap(x => x.s.events.map(e => e.type)));
    expect(kinds).toEqual(new Set(['late_uld', 'offload', 'reweigh']));
  });
  it('keeps events inside the loading, in order', () => {
    for (const { s } of scripts) {
      let last = -1;
      for (const e of s.events) {
        expect(e.at).toBeGreaterThan(0);
        expect(e.at).toBeLessThan(s.basePlan.total * 1.2);
        expect(e.at).toBeGreaterThanOrEqual(last);
        last = e.at;
      }
    }
  });
  it('leaves a consistent load at the end: unique units and positions, limits respected', () => {
    for (const { l, s } of scripts) {
      const end = uldsAt(l.ulds, s.events, s.plan.total);
      expect(new Set(end.map(u => u.uld_id)).size).toBe(end.length);
      expect(new Set(end.map(u => `${u.section}:${u.position}`)).size).toBe(end.length);
      for (const key of Object.keys(config.sections)) {
        const weight = end.filter(u => u.section === key).reduce((n, u) => n + u.weight, 0);
        const before = l.ulds.filter(u => u.section === key).reduce((n, u) => n + u.weight, 0);
        expect(weight).toBeLessThanOrEqual(Math.max(config.sections[key].maxWeight, before) + 1);
      }
      const total = end.reduce((n, u) => n + u.weight, 0);
      expect(total).toBeLessThanOrEqual(Math.max(config.maxPayload, l.totalWeight) + 1);
    }
  });
  it('changes the total weight by exactly the events\' deltas', () => {
    for (const { l, s } of scripts) {
      const end = uldsAt(l.ulds, s.events, s.plan.total);
      const delta = s.events.reduce((n, e) => n + e.weightDelta, 0);
      expect(end.reduce((n, u) => n + u.weight, 0)).toBe(l.ulds.reduce((n, u) => n + u.weight, 0) + delta);
    }
  });
  it('touches only units that had not been loaded yet, and every unit of the end state gets loaded', () => {
    for (const { l, s } of scripts) {
      for (const e of s.events.filter(x => x.type !== 'late_uld')) {
        const status = stateAt(s.plan, e.at - 1).status[e.uld_id];
        expect(status === 'pending' || status === undefined, `${e.type} ${e.uld_id} was ${status}`).toBe(true);
      }
      const end = uldsAt(l.ulds, s.events, s.plan.total);
      const done = stateAt(s.plan, s.plan.total);
      for (const u of end) expect(done.status[u.uld_id], u.uld_id).toBe('loaded');
      expect(done.loaded).toBe(end.length);
    }
  });
  it('late units do not show before their time', () => {
    for (const { s } of scripts) for (const e of s.events.filter(x => x.type === 'late_uld')) {
      expect(stateAt(s.plan, e.at - 1).status[e.uld_id]).toBeUndefined();
      expect(s.plan.steps.find(x => x.uld_id === e.uld_id)!.start).toBeGreaterThanOrEqual(e.at);
    }
  });
  it('does not change the load before the first event, and the estimate is the base one', () => {
    const { l, s } = scripts.find(x => x.s.events.length > 0)!;
    expect(uldsAt(l.ulds, s.events, 0)).toBe(l.ulds);
    expect(totalAt(s, 0)).toBe(s.basePlan.total);
  });
  it('a reweigh keeps the declared weight', () => {
    const hit = scripts.find(x => x.s.events.some(e => e.type === 'reweigh'))!;
    const e = hit.s.events.find(x => x.type === 'reweigh')!;
    const after = uldsAt(hit.l.ulds, [e], e.at).find(u => u.uld_id === e.uld_id)!;
    expect(after.weight).toBe(e.newWeight);
    expect(after.declared_weight).toBe(hit.l.ulds.find(u => u.uld_id === e.uld_id)!.weight);
  });
});
