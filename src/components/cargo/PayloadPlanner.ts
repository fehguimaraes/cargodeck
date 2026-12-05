// How much cargo to load, so the user does not have to type a payload.
//
// The ceiling is the most CargoDeck will ever load for a flight. With a SimBrief OFP it is the
// smallest of:
//  - the payload the OFP was planned with (its fuel was calculated for that weight, so loading
//    more would burn more than the plan allows for);
//  - what the zero-fuel, takeoff and landing weight limits leave once the plan's fuel is on board:
//      ZFW: max_zfw - oew
//      TOW: max_tow - plan_takeoff - oew      (TOW = ZFW + takeoff fuel)
//      LDW: max_ldw - plan_landing - oew      (LDW = ZFW + landing fuel)
//  - the aircraft's maximum payload in CargoDeck's own data.
// Without an OFP (manual entry) it is the aircraft's maximum payload.

import { convertWeight } from './AircraftData';

export type WeightUnit = 'KG' | 'LBS';
export type PayloadMode = 'auto' | 'max' | 'manual';
export type CeilingFactor = 'plan' | 'zfw' | 'tow' | 'ldw' | 'aircraft';

export interface WeightLimits {
  planned_payload?: number;
  oew?: number;
  max_zfw?: number;
  max_tow?: number;
  max_ldw?: number;
  plan_takeoff?: number;
  plan_landing?: number;
  /** people on board counted in the OFP payload (supernumeraries on a freighter): not cargo */
  occupants?: number;
  /** the aircraft's maximum payload from AircraftData, already in the same unit */
  aircraft_max?: number;
}

export interface PayloadMessage {
  level: 'warning' | 'info';
  text: string;
}

export interface PayloadPlan {
  ceiling: number;
  unit: WeightUnit;
  source: 'simbrief' | 'aircraft';
  limiting: CeilingFactor;
  candidates: Partial<Record<CeilingFactor, number>>;
  messages: PayloadMessage[];
}

/**
 * "Auto" loads a share of the ceiling. This range is a placeholder that still has to be
 * calibrated; it only keeps freighters from always leaving at exactly their limit.
 */
export const AUTO_LOAD_FACTOR = { min: 0.7, max: 0.95 };

export const FACTOR_LABELS: Record<CeilingFactor, string> = {
  plan: 'planned payload',
  zfw: 'max zero-fuel weight',
  tow: 'max takeoff weight',
  ldw: 'max landing weight',
  aircraft: 'aircraft data limit'
};

// When two limits coincide, the real limit is the more informative one to report: a plan made at
// "full load" equals the ZFW limit, and a landing-limited MTOW equals the LDW limit.
const ORDER: CeilingFactor[] = ['zfw', 'ldw', 'tow', 'plan', 'aircraft'];
const TIE = 0.999;

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

const fmt = (n: number, unit: WeightUnit) => `${Math.round(n).toLocaleString('en-US')} ${unit}`;

/** Work out the ceiling from an OFP's weights. Returns null when the OFP gives nothing to go on. */
export const deriveCeiling = (limits: WeightLimits, unit: WeightUnit): PayloadPlan | null => {
  const { planned_payload, oew, max_zfw, max_tow, max_ldw, plan_takeoff, plan_landing, aircraft_max } = limits;
  // the OFP payload and every limit derived from it include the people on board; cargo does not
  const occupants = positive(limits.occupants) ? limits.occupants : 0;

  const candidates: Partial<Record<CeilingFactor, number>> = {};
  if (positive(planned_payload)) candidates.plan = Math.max(0, planned_payload - occupants);
  if (positive(max_zfw) && positive(oew)) candidates.zfw = max_zfw - oew - occupants;
  if (positive(max_tow) && positive(oew) && positive(plan_takeoff)) candidates.tow = max_tow - plan_takeoff - oew - occupants;
  if (positive(max_ldw) && positive(oew) && positive(plan_landing)) candidates.ldw = max_ldw - plan_landing - oew - occupants;
  if (positive(aircraft_max)) candidates.aircraft = aircraft_max;

  const present = ORDER.filter(k => candidates[k] !== undefined);
  // the aircraft limit alone says nothing about this flight: let the caller use aircraftPlan()
  if (present.every(k => k === 'aircraft')) return null;

  const limiting = present.reduce((best, k) => (candidates[k] < candidates[best] * TIE ? k : best));
  const ceiling = Math.max(0, Math.floor(candidates[limiting]));

  const messages: PayloadMessage[] = [];
  const structural = (['zfw', 'tow', 'ldw'] as CeilingFactor[]).filter(k => candidates[k] !== undefined);
  const tightest = structural.length
    ? structural.reduce((best, k) => (candidates[k] < candidates[best] * TIE ? k : best))
    : null;

  if (candidates.plan === undefined) {
    messages.push({
      level: 'warning',
      text: 'The OFP has no payload, so its fuel was planned for an empty aircraft. The ceiling comes from the weight limits only: replan with the payload you want to carry.'
    });
  } else if (tightest && candidates.plan > candidates[tightest] * 1.005) {
    messages.push({
      level: 'warning',
      text: `The OFP payload (${fmt(candidates.plan, unit)}) is above what the ${FACTOR_LABELS[tightest]} allows (${fmt(candidates[tightest], unit)}). The load is capped at that.`
    });
  } else if (tightest && candidates.plan < candidates[tightest] * 0.95) {
    messages.push({
      level: 'info',
      text: `The OFP was planned for ${fmt(candidates.plan, unit)} but the weight limits would allow ${fmt(candidates[tightest], unit)}. Replan with more payload if you want to load more.`
    });
  }

  return { ceiling, unit, source: 'simbrief', limiting, candidates, messages };
};

/** Ceiling for a flight without an OFP: the aircraft's maximum payload (AircraftData is in kg). */
export const aircraftPlan = (aircraftConfig, unit: WeightUnit): PayloadPlan => {
  const maxKg = aircraftConfig?.maxPayload || 0;
  const ceiling = Math.floor(unit === 'KG' ? maxKg : convertWeight(maxKg, 'KG', 'LBS'));
  return {
    ceiling,
    unit,
    source: 'aircraft',
    limiting: 'aircraft',
    candidates: { aircraft: ceiling },
    messages: []
  };
};

/**
 * The payload to generate for this flight.
 *  - max:    the whole ceiling
 *  - auto:   a share of the ceiling between AUTO_LOAD_FACTOR.min and .max
 *  - manual: what the user typed, never above the ceiling (falls back to auto if it is not a number)
 * `rand` is injectable so generation can be made reproducible.
 */
export const targetPayload = (
  plan: PayloadPlan,
  mode: PayloadMode = 'auto',
  manualPayload: number | null = null,
  rand: () => number = Math.random
): number => {
  if (mode === 'manual' && positive(manualPayload)) return Math.min(manualPayload, plan.ceiling);
  if (mode === 'max') return plan.ceiling;
  const factor = AUTO_LOAD_FACTOR.min + rand() * (AUTO_LOAD_FACTOR.max - AUTO_LOAD_FACTOR.min);
  return Math.round((plan.ceiling * factor) / 10) * 10;
};
