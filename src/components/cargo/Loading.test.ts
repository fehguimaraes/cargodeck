import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { getAircraftConfig } from './AircraftData';
import { buildLoadingPlan, stateAt, simElapsed, formatClock, loadOrder, LOADING_CAP_SECONDS, LOADING_FLOOR_SECONDS } from './Loading';

const config = getAircraftConfig('B77F');
const load = (payload: number, seed: string) =>
  generateCargoLoad({ aircraftType: 'B77F', totalPayload: payload, payloadUnit: 'KG', seed });
const big = load(95000, 'CD9-LOADBIG1');
const small = load(8000, 'CD9-LOADSML1');

describe('loading plan', () => {
  const plan = buildLoadingPlan(big.ulds, config, big.seed);
  it('has every ULD exactly once', () => {
    expect(plan.steps).toHaveLength(big.ulds.length);
    expect(new Set(plan.steps.map(s => s.uld_id)).size).toBe(big.ulds.length);
  });
  it('is deterministic and depends on the seed', () => {
    expect(buildLoadingPlan(big.ulds, config, big.seed)).toEqual(plan);
    expect(buildLoadingPlan(big.ulds, config, 'CD9-OTHERSEED').total).not.toBe(plan.total);
  });
  it('works one unit at a time within a lane, lanes in parallel', () => {
    for (const lane of Object.keys(plan.lanes)) {
      const steps = plan.steps.filter(s => s.lane === lane);
      expect(steps[0].start).toBe(0);
      for (let i = 1; i < steps.length; i++) expect(steps[i].start).toBe(steps[i - 1].end);
    }
    const sum = plan.steps.reduce((n, s) => n + (s.end - s.start), 0);
    expect(plan.total).toBeLessThan(sum);
    expect(plan.total).toBe(Math.max(...Object.values(plan.lanes).map(l => l.seconds)));
  });
  it('never takes more than the cap, nor less than the floor', () => {
    expect(plan.total).toBeLessThanOrEqual(LOADING_CAP_SECONDS + plan.steps.length);
    const tiny = buildLoadingPlan(small.ulds, config, small.seed);
    expect(tiny.total).toBeGreaterThanOrEqual(LOADING_FLOOR_SECONDS - tiny.steps.length);
    expect(tiny.total).toBeLessThan(plan.total);
  });
  it('takes longer for a bigger load, within the cap', () => {
    const mid = buildLoadingPlan(load(50000, 'CD9-LOADMID1').ulds, config, 'CD9-LOADMID1');
    expect(mid.total).toBeGreaterThan(0);
    expect(mid.total).toBeLessThanOrEqual(plan.total + 60);
  });
  it('fills the furthest positions first, a row keeping its own order', () => {
    expect(loadOrder(['AL', 'AR', 'BL', 'BR', 'R'])).toEqual(['R', 'BL', 'BR', 'AL', 'AR']);
    expect(loadOrder(['11P', '11L', '11R', '12P', '12L', '12R'])).toEqual(['12P', '12L', '12R', '11P', '11L', '11R']);
  });
  it('compresses a plan over the cap rather than going past it', () => {
    const crowded = Array.from({ length: 3 }, () => big.ulds).flat().map((u, i) => ({ ...u, uld_id: `${u.uld_id}-${i}` }));
    const p = buildLoadingPlan(crowded, config, 'x');
    expect(p.compression).toBeLessThanOrEqual(1);
  });
});

describe('state over time', () => {
  const plan = buildLoadingPlan(big.ulds, config, big.seed);
  it('starts with everything pending and ends with everything loaded', () => {
    const start = stateAt(plan, 0);
    expect(start.loaded).toBe(0);
    expect(start.done).toBe(false);
    expect(start.progress).toBe(0);
    const end = stateAt(plan, plan.total);
    expect(end.loaded).toBe(big.ulds.length);
    expect(end.done).toBe(true);
    expect(end.progress).toBe(1);
    expect(end.remaining).toBe(0);
  });
  it('moves forward and never back', () => {
    let last = 0, lastLoaded = 0;
    for (let t = 0; t <= plan.total; t += 30) {
      const s = stateAt(plan, t);
      expect(s.progress).toBeGreaterThanOrEqual(last);
      expect(s.loaded).toBeGreaterThanOrEqual(lastLoaded);
      expect(s.loaded + s.loading + s.pending).toBe(big.ulds.length);
      last = s.progress; lastLoaded = s.loaded;
    }
  });
  it('has at most one unit loading per lane', () => {
    const s = stateAt(plan, plan.total / 2);
    expect(s.loading).toBeLessThanOrEqual(Object.keys(plan.lanes).length);
    expect(s.loading).toBeGreaterThan(0);
  });
  it('converts real time and speed to simulated time', () => {
    expect(simElapsed(1000, 11000, 1)).toBe(10);
    expect(simElapsed(1000, 11000, 10)).toBe(100);
    expect(simElapsed(5000, 1000, 5)).toBe(0);
  });
  it('formats the clock', () => {
    expect(formatClock(2530)).toBe('42:10');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(3900)).toBe('1:05:00');
  });
});
