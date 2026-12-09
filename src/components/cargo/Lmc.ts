// The Last Minute Change (LMC): what changed in the load after the loading plan was issued, and
// whether the change is small enough to go on with the same release or needs a new one.
//
// RELIABILITY: real limits belong to the operator and the aircraft (a manual for one type allows
// +-300 kg, a 777 operator's manual 100 kg at high weights, other places 1,000 kg or more). These
// are the simulation's own limits: a change of the cargo weight (net, against the load issued) over
// LMC_WEIGHT_LIMIT, a shift of the ZFW CG over LMC_CG_LIMIT, or a CG outside the limits.

import { uldsAt } from './Events';
import type { LoadingEvent } from './Events';
import { calculateZfwCg, cgLimits } from './CenterOfGravity';

/** kg of cargo weight, net, between the load issued and the load now */
export const LMC_WEIGHT_LIMIT = 1000;
/** % MAC of ZFW CG between the load issued and the load now */
export const LMC_CG_LIMIT = 1.0;

export interface Lmc {
  /** the changes so far, in order */
  changes: LoadingEvent[];
  plannedWeight: number;
  currentWeight: number;
  /** current minus planned, kg (net) */
  weightDelta: number;
  plannedCg: number;
  currentCg: number;
  cgShift: number;
  cgOutsideLimits: boolean;
  weightOverLimit: boolean;
  cgOverLimit: boolean;
  /** the change is too big for the same release */
  releaseRequired: boolean;
  /** why a new release is needed, in words */
  reasons: string[];
  /** dangerous goods, live animals or perishables were added, removed or reweighed: the NOTOC has to be reissued */
  notocRevision: boolean;
}

const sum = (ulds: any[]) => ulds.reduce((n, u) => n + (u.weight || 0), 0);

/** The LMC for the events that have happened by `elapsed`, or null when nothing has changed. */
export const buildLmc = (plannedUlds: any[], events: LoadingEvent[], elapsed: number, config: any): Lmc | null => {
  const changes = events.filter(e => e.at <= elapsed);
  if (changes.length === 0) return null;
  const current = uldsAt(plannedUlds, events, elapsed);

  const plannedWeight = sum(plannedUlds);
  const currentWeight = sum(current);
  const weightDelta = currentWeight - plannedWeight;
  const plannedCg = calculateZfwCg(plannedUlds, config);
  const currentCg = calculateZfwCg(current, config);
  const cgShift = currentCg - plannedCg;
  const range = cgLimits(current, config);
  const cgOutsideLimits = !!range && (currentCg < range.forward || currentCg > range.aft);
  const weightOverLimit = Math.abs(weightDelta) > LMC_WEIGHT_LIMIT;
  const cgOverLimit = Math.abs(cgShift) >= LMC_CG_LIMIT;

  const reasons: string[] = [];
  if (weightOverLimit) reasons.push(`CARGO WEIGHT CHANGED BY ${weightDelta > 0 ? '+' : '-'}${Math.abs(Math.round(weightDelta))} KG (LIMIT ${LMC_WEIGHT_LIMIT} KG)`);
  if (cgOverLimit) reasons.push(`ZFW CG MOVED BY ${cgShift > 0 ? '+' : '-'}${Math.abs(cgShift).toFixed(1)} PCT MAC (LIMIT ${LMC_CG_LIMIT.toFixed(1)})`);
  if (cgOutsideLimits) reasons.push('ZFW CG IS OUTSIDE THE LIMITS');

  return {
    changes, plannedWeight, currentWeight, weightDelta, plannedCg, currentCg, cgShift,
    cgOutsideLimits, weightOverLimit, cgOverLimit,
    releaseRequired: reasons.length > 0, reasons,
    notocRevision: changes.some(c => c.dg || c.special)
  };
};
