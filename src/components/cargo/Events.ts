// Things that happen while the aircraft is being loaded: a unit that turns up late, a unit taken
// off, a unit that weighs something else than declared.
//
// The whole script is made when the loading plan is issued, from the seed: the same load and seed
// give the same events. The plan is frozen by then, so each event is resolved against the exact
// state of the load at its time, and is always possible (a free position, a unit that has not
// been loaded yet, limits respected). While the loading runs, the screen only applies the events
// whose time has come (uldsAt, totalAt).
//
// RELIABILITY: which events, how often and the reasons are inventions of the simulation.

import { getAircraftConfig, ULD_TYPES } from './AircraftData';
import { generateCargoLoad } from './CargoGenerator';
import { checkPosition } from './MoveEngine';
import { createRng } from './Random';
import { addStep, buildLoadingPlan, removeStep, stateAt, unitSeconds } from './Loading';
import type { LoadingPlan } from './Loading';

export type EventLevel = 'none' | 'random';
export type EventType = 'late_uld' | 'offload' | 'reweigh';

export interface LoadingEvent {
  id: string;
  /** simulated seconds from the start of the loading */
  at: number;
  type: EventType;
  title: string;
  detail: string;
  /** the unit it is about (for a late unit: the new one) */
  uld_id: string;
  /** the new unit (late_uld) */
  uld?: any;
  /** the unit's weight after a reweigh, kg */
  newWeight?: number;
  /** change to the cargo weight, kg (negative when something comes off) */
  weightDelta: number;
  /** facts for the LMC */
  action: 'ADD' | 'REMOVE' | 'REWEIGH';
  position: string;
  section: string;
  section_name: string;
  description: string;
  awb: string;
  /** weight before and after, kg */
  from: number;
  to: number;
  /** why (offloads); for the others a short fixed text */
  reason: string;
  /** does the unit carry dangerous goods that go on the NOTOC? */
  dg: boolean;
  /** live animals or temperature controlled cargo: listed on the NOTOC as other special load */
  special: boolean;
  /** the plan's total time once this has happened, so the estimate can move like it would at the ramp */
  totalAfter: number;
}

export interface LoadingScript {
  /** the plan with all the events in it */
  plan: LoadingPlan;
  /** the plan as issued: what the person was told */
  basePlan: LoadingPlan;
  events: LoadingEvent[];
}

export interface EventContext {
  aircraftType: string;
  operator?: string;
  origin?: string;
  destination?: string;
  useRealWorldCompanies?: boolean;
}

/** How many events a loading gets: none is possible even on "random". */
const COUNT_WEIGHTS: Array<[number, number]> = [[0, 0.15], [1, 0.35], [2, 0.3], [3, 0.2]];
const TYPE_WEIGHTS: Array<[EventType, number]> = [['late_uld', 0.4], ['offload', 0.35], ['reweigh', 0.25]];

const OFFLOAD_REASONS = {
  damaged: 'damaged package found on inspection, possible leak',
  documents: 'documents not complete (cannot be accepted as it is)',
  cancelled: 'shipper cancelled the booking',
  customs: 'customs hold',
  cold: 'cold chain broken while waiting at the ramp'
};

const facts = (uld: any, action: 'ADD' | 'REMOVE' | 'REWEIGH', from: number, to: number, reason: string) => ({
  action, position: uld.position, section: uld.section, section_name: uld.section_name, description: uld.cargo_description,
  awb: uld.awb_number, from, to, reason, dg: (uld.dg_items || []).some(d => d.notoc),
  special: uld.category === 'live_animals' || !!uld.temp_controlled
});

const kg = (n: number) => `${Math.round(n).toLocaleString('en-US')} kg`;
const positionKeys = (ulds: any[]) => ulds.map(u => `${u.section}:${u.position}`);

/** The ULDs after the events up to time `t` have happened. The same array when none has. */
export const uldsAt = (base: any[], events: LoadingEvent[], t: number): any[] => {
  const due = events.filter(e => e.at <= t);
  if (due.length === 0) return base;
  let ulds = base;
  for (const e of due) {
    if (e.type === 'late_uld') ulds = [...ulds, e.uld];
    else if (e.type === 'offload') ulds = ulds.filter(u => u.uld_id !== e.uld_id);
    else ulds = ulds.map(u => (u.uld_id === e.uld_id ? reweighed(u, e.newWeight!) : u));
  }
  return ulds;
};

const reweighed = (uld: any, weight: number) => ({
  ...uld,
  declared_weight: uld.declared_weight ?? uld.weight,
  weight,
  gross_weight: weight + (uld.tare_weight || 0),
  density: uld.volume_used > 0 ? Math.round(weight / uld.volume_used) : uld.density
});

/** The plan's total time as it is known at time `t` (the base total until an event changes it). */
export const totalAt = (script: LoadingScript, t: number): number => {
  const due = script.events.filter(e => e.at <= t);
  return due.length > 0 ? due[due.length - 1].totalAfter : script.basePlan.total;
};

const pendingUlds = (ulds: any[], plan: LoadingPlan, at: number) => {
  const status = stateAt(plan, at).status;
  return ulds.filter(u => status[u.uld_id] === 'pending');
};

const lateUld = (ulds: any[], ctx: EventContext, at: number, rng, seed: string, index: number) => {
  const config = getAircraftConfig(ctx.aircraftType);
  const total = ulds.reduce((s, u) => s + u.weight, 0);
  const sectionWeight = (key: string) => ulds.filter(u => u.section === key).reduce((s, u) => s + u.weight, 0);
  for (let attempt = 0; attempt < 6; attempt++) {
    const target = 600 + Math.floor(rng.next() * 2200);
    const generated = generateCargoLoad({
      aircraftType: ctx.aircraftType, totalPayload: target, payloadUnit: 'KG', operator: ctx.operator,
      origin: ctx.origin, destination: ctx.destination, useRealWorldCompanies: ctx.useRealWorldCompanies,
      occupiedPositions: positionKeys(ulds), seed: `${seed}|late${index}|${attempt}`
    });
    for (const uld of generated.ulds) {
      const section = config.sections[uld.section];
      if (!section || uld.uld_type === 'BULK') continue;
      if (ulds.some(u => u.uld_id === uld.uld_id)) continue;
      if (ulds.some(u => u.section === uld.section && u.position === uld.position)) continue;
      if (!checkPosition(uld, uld.section, uld.position, ulds, config).ok) continue;
      if (sectionWeight(uld.section) + uld.weight > section.maxWeight) continue;
      if (uld.weight + (uld.tare_weight || 0) > section.maxUldWeight) continue;
      if (total + uld.weight > config.maxPayload) continue;
      return { ...uld, shipment_part: 1, shipment_parts: 1, shipment_weight: uld.weight, late_arrival: true };
    }
  }
  return null;
};

const offloadReason = (uld: any, rng): string => {
  const hasDg = (uld.dg_items || []).some(d => d.notoc);
  const options: Array<[string, number]> = [[OFFLOAD_REASONS.documents, 0.3], [OFFLOAD_REASONS.cancelled, 0.25], [OFFLOAD_REASONS.customs, 0.25]];
  if (hasDg) options.push([OFFLOAD_REASONS.damaged, 0.6]);
  else options.push([OFFLOAD_REASONS.damaged, 0.1]);
  if (uld.temp_controlled && !uld.active_cooling) options.push([OFFLOAD_REASONS.cold, 0.3]);
  return rng.weighted(options, o => o[1])[0];
};

/** Makes the script of a loading: the plan as issued plus the events (none when the level is "none"). */
export const buildLoadingScript = (
  ulds: any[], ctx: EventContext, seed: string, level: EventLevel = 'random'
): LoadingScript => {
  const config = getAircraftConfig(ctx.aircraftType);
  const basePlan = buildLoadingPlan(ulds, config, seed);
  const rng = createRng(seed || 'no-seed', 'events');

  const count = level === 'none' ? 0 : rng.weighted(COUNT_WEIGHTS, c => c[1])[0];
  // times in the middle of the loading, in order and not on top of each other
  const times: number[] = [];
  for (let i = 0; i < count; i++) times.push(basePlan.total * (0.15 + rng.next() * 0.7));
  times.sort((a, b) => a - b);
  for (let i = 1; i < times.length; i++) times[i] = Math.max(times[i], times[i - 1] + 120);

  let plan = basePlan;
  let current = ulds;
  const events: LoadingEvent[] = [];

  times.forEach((rawAt, index) => {
    const at = Math.round(rawAt);
    const pending = pendingUlds(current, plan, at).filter(u => !u.locked);
    const kinds = rng.shuffle(TYPE_WEIGHTS.map(t => t[0]));
    // draw the kind by weight, then fall back to the others if it cannot happen
    const first = rng.weighted(TYPE_WEIGHTS, t => t[1])[0];
    const order = [first, ...kinds.filter(k => k !== first)];

    for (const kind of order) {
      let event: LoadingEvent | null = null;

      if (kind === 'late_uld') {
        const uld = lateUld(current, ctx, at, rng, seed, index);
        if (uld) {
          const added = addStep(plan, uld, at, unitSeconds(uld, rng));
          event = {
            id: `ev${index + 1}`, at, type: 'late_uld', uld_id: uld.uld_id, uld, weightDelta: uld.weight, totalAfter: 0,
            ...facts(uld, 'ADD', 0, uld.weight, 'LATE ARRIVAL AFTER THE PLAN WAS ISSUED'),
            title: 'Late cargo',
            detail: `${uld.uld_id} (${uld.cargo_description}, ${kg(uld.weight)}, AWB ${uld.awb_number}) arrived after the plan was issued. Loading it at ${uld.position} (${uld.section_name}).`
          };
          plan = added;
        }
      } else if (kind === 'offload' && pending.length > 1) {
        const uld = rng.pick(pending);
        const reason = offloadReason(uld, rng);
        event = {
          id: `ev${index + 1}`, at, type: 'offload', uld_id: uld.uld_id, weightDelta: -uld.weight, totalAfter: 0,
          ...facts(uld, 'REMOVE', uld.weight, 0, reason),
          title: 'Offload',
          detail: `${uld.uld_id} (${uld.cargo_description}, ${kg(uld.weight)}) at ${uld.position} is not to be loaded: ${reason}.`
        };
        plan = removeStep(plan, uld.uld_id, at);
      } else if (kind === 'reweigh' && pending.length > 0) {
        const uld = rng.pick(pending);
        const section = config.sections[uld.section];
        const limit = Math.min(ULD_TYPES[uld.uld_type]?.maxGross || Infinity, section?.maxUldWeight || Infinity);
        const room = Math.floor(limit - (uld.tare_weight || 0) - uld.weight);
        const size = Math.max(15, Math.round(uld.weight * (0.02 + rng.next() * 0.04)));
        let delta = rng.chance(0.5) ? size : -size;
        if (delta > 0 && delta > room) delta = -size;
        if (uld.weight + delta > 0) {
          event = {
            id: `ev${index + 1}`, at, type: 'reweigh', uld_id: uld.uld_id, newWeight: uld.weight + delta, weightDelta: delta, totalAfter: 0,
            ...facts(uld, 'REWEIGH', uld.weight, uld.weight + delta, 'ACTUAL WEIGHT DIFFERS FROM THE DECLARED ONE'),
            title: 'Reweigh',
            detail: `${uld.uld_id} (${uld.cargo_description}) at ${uld.position} weighs ${kg(uld.weight + delta)}, declared ${kg(uld.weight)} (${delta > 0 ? '+' : '-'}${Math.abs(delta)} kg). The weight is corrected.`
          };
        }
      }

      if (event) {
        current = uldsAt(current, [event], at);
        event.totalAfter = Math.max(plan.total, at + 60);
        events.push(event);
        break;
      }
    }
  });

  return { plan, basePlan, events };
};
