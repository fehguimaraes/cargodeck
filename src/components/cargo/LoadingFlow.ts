// The stages a load goes through, and the clock of the loading stage.
//
//   planning        the plan is being made; everything can be edited
//   issued          the loading plan is issued to the ramp: the plan is frozen, loading has not begun
//   loading         units go on board over simulated time (see Loading.ts)
//   complete        everything is in place
//
// Pure state transitions: the screen holds one Flow and the time is always passed in.

export type Phase = 'planning' | 'issued' | 'loading' | 'complete';

export interface Flow {
  phase: Phase;
  /** simulated seconds per real second; 0 while paused */
  speed: number;
  /** real time (ms) at which simBase was true */
  anchorAt: number;
  /** simulated seconds of loading done at anchorAt */
  simBase: number;
}

export const DEFAULT_SPEED = 10;

export const initialFlow = (): Flow => ({ phase: 'planning', speed: DEFAULT_SPEED, anchorAt: 0, simBase: 0 });

/** Simulated seconds of loading done at `now` (ms). */
export const elapsedAt = (flow: Flow, now: number): number =>
  flow.phase === 'planning' || flow.phase === 'issued'
    ? 0
    : flow.simBase + Math.max(0, ((now - flow.anchorAt) / 1000) * flow.speed);

export const issuePlan = (flow: Flow): Flow => (flow.phase === 'planning' ? { ...flow, phase: 'issued' } : flow);

/** Take the plan back: only before loading has begun. */
export const revokePlan = (flow: Flow): Flow => (flow.phase === 'issued' ? { ...flow, phase: 'planning' } : flow);

export const beginLoading = (flow: Flow, now: number): Flow =>
  flow.phase === 'issued' ? { ...flow, phase: 'loading', anchorAt: now, simBase: 0 } : flow;

/** Change the speed (0 pauses) without losing the progress so far. */
export const setSpeed = (flow: Flow, now: number, speed: number): Flow =>
  flow.phase === 'loading' || flow.phase === 'issued'
    ? { ...flow, speed, anchorAt: now, simBase: flow.phase === 'loading' ? elapsedAt(flow, now) : 0 }
    : flow;

/** Moves to complete once the elapsed time reaches the plan's total. Returns the same object when nothing changes. */
export const advance = (flow: Flow, now: number, total: number): Flow =>
  flow.phase === 'loading' && elapsedAt(flow, now) >= total ? { ...flow, phase: 'complete', simBase: total, anchorAt: now } : flow;

/** Back to planning from anywhere (a new flight, a new plan). */
export const reset = (): Flow => initialFlow();

/** Can the plan still be edited? */
export const canEdit = (flow: Flow): boolean => flow.phase === 'planning';

export const PHASE_LABEL: Record<Phase, string> = {
  planning: 'PLANNING',
  issued: 'LOADING PLAN ISSUED',
  loading: 'LOADING',
  complete: 'LOADING COMPLETE'
};
