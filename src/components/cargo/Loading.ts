// The loading of the aircraft as a function of time: which ULD is being put on board when.
//
// Pure and deterministic: a loading is built from the ULDs, the aircraft and the seed, and "what
// has happened after N seconds" is computed from it, so nothing has to be stored but when the
// loading started and at what speed. Closing the tab changes nothing.
//
// RELIABILITY: every figure here is an assumption of the simulation, not data from a handling
// manual or a loading study: the time per unit type, the crews working in parallel (one line per
// compartment), the order (the position furthest from the door first) and the one hour cap.

import { positionRow } from './Adjacency';
import { createRng } from './Random';
import { ULD_TYPES } from './AircraftData';

/** A loading never takes longer than this (simulated seconds): longer plans are compressed to fit. */
export const LOADING_CAP_SECONDS = 3600;
/** ...and never less than this, so even a tiny load takes a moment. */
export const LOADING_FLOOR_SECONDS = 300;

/** The speeds offered: how many simulated seconds pass per real second. */
export const SPEEDS = [1, 5, 10, 30] as const;

/** Seconds to put one unit on board: [min, max] before the weight adjustment. Containers are quicker than pallets. */
const UNIT_SECONDS: Record<string, [number, number]> = {
  PMC: [90, 150], PAG: [90, 150], PLA: [100, 160], PGA: [200, 300], AMJ: [110, 170], RAP: [130, 190],
  LD7: [70, 110], LD3: [40, 70], AKE: [40, 70], AKH: [35, 60], AAA: [45, 75], LD1: [45, 75], LD2: [35, 60],
  DQF: [40, 70], RKN: [60, 90]
};
const DEFAULT_SECONDS: [number, number] = [80, 130];
/** Bulk is loose pieces stacked by hand: it takes by weight. */
const bulkSeconds = (weight: number): number => Math.min(600, 180 + weight * 0.25);
/** A heavy unit is handled more carefully: up to 30% more at the unit's maximum gross weight. */
const HEAVY_EXTRA = 0.3;
/** Each unit takes 85% to 115% of its nominal time. */
const JITTER = 0.15;

export interface LoadStep {
  uld_id: string;
  lane: string;
  /** simulated seconds from the start of the loading */
  start: number;
  end: number;
  /** 0-based place in the lane's order */
  order: number;
}

export interface LoadingPlan {
  steps: LoadStep[];
  /** simulated seconds from start to the last unit in place */
  total: number;
  /** 1 when the plan fits as it is, below 1 when it was compressed to the cap */
  compression: number;
  lanes: Record<string, { count: number; seconds: number }>;
}

/**
 * Order in which a section's positions are filled: furthest from the door first, so nothing has to be
 * pushed past a unit already in place. Rows are taken last to first, and a row keeps its own order.
 */
export const loadOrder = (positions: string[]): string[] => {
  const rows: string[] = [];
  for (const position of positions) {
    const row = positionRow(position);
    if (!rows.includes(row)) rows.push(row);
  }
  return rows.reverse().flatMap(row => positions.filter(p => positionRow(p) === row));
};

const nominalSeconds = (uld: any, rng): number => {
  const jitter = 1 - JITTER + rng.next() * 2 * JITTER;
  if (uld.uld_type === 'BULK') return bulkSeconds(uld.weight || 0) * jitter;
  const [lo, hi] = UNIT_SECONDS[uld.uld_type] || DEFAULT_SECONDS;
  const spec = ULD_TYPES[uld.uld_type];
  const heavy = spec?.maxGross ? Math.min(1, ((uld.weight || 0) + (uld.tare_weight || 0)) / spec.maxGross) * HEAVY_EXTRA : 0;
  return (lo + rng.next() * (hi - lo)) * (1 + heavy) * jitter;
};

export const buildLoadingPlan = (ulds: any[], config: any, seed: string): LoadingPlan => {
  const rng = createRng(seed || 'no-seed', 'loading');
  const lanes: Record<string, LoadStep[]> = {};
  const raw: Array<{ uld_id: string; lane: string; seconds: number }> = [];

  // one line per section; the durations are drawn in a fixed order so the seed fixes them
  for (const [key, section] of Object.entries<any>(config.sections)) {
    const inSection = ulds.filter(u => u.section === key);
    for (const position of loadOrder(section.positions)) {
      const uld = inSection.find(u => u.position === position);
      if (uld) raw.push({ uld_id: uld.uld_id, lane: key, seconds: nominalSeconds(uld, rng) });
    }
  }

  const laneSeconds: Record<string, number> = {};
  for (const item of raw) laneSeconds[item.lane] = (laneSeconds[item.lane] || 0) + item.seconds;
  const longest = Math.max(0, ...Object.values(laneSeconds));

  // compress what is over the cap; stretch what is under the floor
  const target = Math.min(LOADING_CAP_SECONDS, Math.max(LOADING_FLOOR_SECONDS, longest));
  const compression = longest > 0 ? target / longest : 1;

  const clock: Record<string, number> = {};
  const steps: LoadStep[] = [];
  for (const item of raw) {
    const seconds = Math.max(1, Math.round(item.seconds * compression));
    const start = clock[item.lane] || 0;
    clock[item.lane] = start + seconds;
    lanes[item.lane] = lanes[item.lane] || [];
    steps.push({ uld_id: item.uld_id, lane: item.lane, start, end: start + seconds, order: lanes[item.lane].length });
    lanes[item.lane].push(steps[steps.length - 1]);
  }

  const total = steps.reduce((max, s) => Math.max(max, s.end), 0);
  const summary: LoadingPlan['lanes'] = {};
  for (const [lane, list] of Object.entries(lanes)) summary[lane] = { count: list.length, seconds: list[list.length - 1].end };
  return { steps, total, compression, lanes: summary };
};

export type UnitStatus = 'pending' | 'loading' | 'loaded';

export interface LoadingState {
  elapsed: number;
  /** 0 to 1: the share of the work done (by the time the units take) */
  progress: number;
  done: boolean;
  status: Record<string, UnitStatus>;
  loaded: number;
  loading: number;
  pending: number;
  /** simulated seconds left */
  remaining: number;
}

/** What the loading looks like `elapsed` simulated seconds after it began. */
export const stateAt = (plan: LoadingPlan, elapsed: number): LoadingState => {
  const t = Math.max(0, Math.min(elapsed, plan.total));
  const status: Record<string, UnitStatus> = {};
  let loaded = 0, loading = 0, pending = 0, workDone = 0, work = 0;
  for (const step of plan.steps) {
    const length = step.end - step.start;
    work += length;
    if (t >= step.end) { status[step.uld_id] = 'loaded'; loaded++; workDone += length; }
    else if (t >= step.start) { status[step.uld_id] = 'loading'; loading++; workDone += t - step.start; }
    else { status[step.uld_id] = 'pending'; pending++; }
  }
  return {
    elapsed: t, progress: work > 0 ? workDone / work : 1, done: t >= plan.total, status,
    loaded, loading, pending, remaining: Math.max(0, plan.total - t)
  };
};

/** Simulated seconds that have passed, given when the loading began (ms), now (ms) and the speed. */
export const simElapsed = (startedAt: number, now: number, speed: number): number =>
  Math.max(0, ((now - startedAt) / 1000) * speed);

/** "42:10" for 2530 seconds; "1:05:00" over an hour. */
export const formatClock = (seconds: number): string => {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0'), rr = String(r).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${rr}` : `${mm}:${rr}`;
};
