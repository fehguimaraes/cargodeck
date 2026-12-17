// The Loadsheet: weights against their limits, and the CG at zero fuel, takeoff and landing.
//
// Preliminary while the load is being planned and loaded; final once the loading is complete.
// The weights and fuel come from the OFP (SimBrief), so a flight typed in by hand has no loadsheet.
// The CG of the ZFW is the measured one; with fuel it needs the measured fuel table of the aircraft
// (see CenterOfGravity.ts), and says so when it is missing.

import { calculateZfwCg, calculateCgWithFuel, cgLimits, cgIsMeasured } from './CenterOfGravity';
import { convertWeight } from './AircraftData';
import { compartmentTemps } from './Temperature';
import type { CompartmentTemp } from './Temperature';

export interface WeightsPlan {
  oew?: number; occupants?: number; max_zfw?: number; max_tow?: number; max_ldw?: number;
  taxi?: number; ramp?: number; takeoff?: number; landing?: number;
}

export interface LoadsheetLine { label: string; kg: number; limit?: number; margin?: number; over: boolean }

export interface CompartmentLine { key: string; name: string; ulds: number; kg: number; limit?: number; margin?: number; over: boolean }

export interface Loadsheet {
  oew: number; occupants: number; cargo: number;
  compartments: CompartmentLine[];
  temps: CompartmentTemp[];
  lines: LoadsheetLine[];
  fuel: { ramp: number; taxi: number; takeoff: number; burn: number; landing: number };
  cg: { zfw: number; zfwLimits?: { forward: number; aft: number }; tow: number | null; lw: number | null; measured: boolean };
  warnings: string[];
}

const toKg = (value: number | undefined, unit: string) =>
  !value ? 0 : unit === 'LBS' ? convertWeight(value, 'LBS', 'KG') : value;

/** The loadsheet for this cargo, or null when the flight has no OFP weights. */
export const buildLoadsheet = (flightData: any, ulds: any[], config: any): Loadsheet | null => {
  const plan: WeightsPlan | undefined = flightData?.weights_plan;
  if (!plan || !(plan.takeoff || plan.landing || plan.max_tow)) return null;
  const unit = flightData.payload_unit || 'KG';
  const kg = (v?: number) => toKg(v, unit);

  const cargo = ulds.reduce((n, u) => n + (u.weight || 0), 0);
  const oew = kg(plan.oew) || config?.cgModel?.base?.weight || 0;
  const occupants = kg(plan.occupants);
  const zfw = oew + occupants + cargo;
  const takeoff = kg(plan.takeoff);
  const landing = kg(plan.landing);
  const tow = zfw + takeoff;
  const ldw = zfw + landing;

  const line = (label: string, value: number, limit?: number): LoadsheetLine => {
    const lim = kg(limit) || undefined;
    return { label, kg: value, limit: lim, margin: lim === undefined ? undefined : lim - value, over: lim !== undefined && value > lim };
  };
  const lines = [line('ZERO FUEL WEIGHT', zfw, plan.max_zfw), line('TAKEOFF WEIGHT', tow, plan.max_tow), line('LANDING WEIGHT', ldw, plan.max_ldw)];

  const cgZfw = calculateZfwCg(ulds, config);
  const cgTow = calculateCgWithFuel(ulds, takeoff, config);
  const cgLw = calculateCgWithFuel(ulds, landing, config);
  const limits = cgLimits(ulds, config);

  const compartments: CompartmentLine[] = Object.entries(config?.sections || {}).map(([key, sec]: [string, any]) => {
    const inside = ulds.filter(u => u.section === key);
    const w = inside.reduce((n, u) => n + (u.weight || 0), 0);
    const limit = sec.maxWeight as number | undefined;
    return { key, name: String(sec.name || key), ulds: inside.length, kg: w, limit, margin: limit === undefined ? undefined : limit - w, over: limit !== undefined && w > limit };
  });

  const warnings: string[] = [];
  const names = ['ZFW OVER MZFW', 'TOW OVER MTOW', 'LW OVER MLW'];
  lines.forEach((l, i) => { if (l.over) warnings.push(`${names[i]} BY ${Math.round(-(l.margin as number))} KG`); });
  compartments.filter(c => c.over).forEach(c => warnings.push(`${c.name.toUpperCase()} OVER LIMIT BY ${Math.round(-(c.margin as number))} KG`));
  const temps = compartmentTemps(ulds, config);
  temps.filter(t => t.conflict).forEach(t => warnings.push(`TEMPERATURE CONFLICT IN ${t.name.toUpperCase()}`));
  if (limits && (cgZfw < limits.forward || cgZfw > limits.aft)) warnings.push('ZFW CG OUTSIDE LIMITS');

  return {
    oew, occupants, cargo, compartments, temps, lines,
    fuel: { ramp: kg(plan.ramp), taxi: kg(plan.taxi), takeoff, burn: Math.max(0, takeoff - landing), landing },
    cg: { zfw: cgZfw, zfwLimits: limits, tow: cgTow, lw: cgLw, measured: cgIsMeasured(config) },
    warnings
  };
};
