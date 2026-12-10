// Centre of gravity of the zero fuel weight (ZFW CG), in % MAC.
//
// MEASURED model (Boeing 777F): the PMDG 777F for MSFS 2024 only takes the weight of four
// compartments (main deck, forward hold, aft hold, bulk) and works out the rest itself, so its ZFW
// CG is fixed by those four numbers. It was measured by loading one compartment at a time and then
// all four together, and it turned out to be linear: each compartment acts as a single arm, and
//
//     CG = (baseWeight * baseCg + sum(weight_i * arm_i)) / (baseWeight + sum(weight_i))
//
// The arms are fitted to 15 readings (maximum difference 0.05 % MAC, below the one decimal the EFB
// shows) and five more loads, chosen afterwards, matched the prediction exactly. Within a
// compartment the position of a ULD does not matter, in the aircraft as in this model.
//
// What it does NOT cover: fuel (this is the ZFW CG, the one the EFB shows), another weight of the
// empty aircraft (the base is what the PMDG showed with no payload), other aircraft (see
// APPROXIMATE_ARMS, the original author's guess, kept for them). Only the cargo weight counts, not
// the tare of the ULDs, because the cargo weight is what is typed into the sim.

export interface CgModel {
  kind: 'measured' | 'approximate';
  /** zero payload: ZFW (kg) and its CG (% MAC) */
  base?: { weight: number; cg: number };
  /** % MAC contributed per kg-fraction: the arm of each compartment, by section key */
  arms: Record<string, number>;
  source: string;
}

export const PMDG_777F_CG: CgModel = {
  kind: 'measured',
  base: { weight: 144552, cg: 22.9 },
  arms: { mainDeck: 33.53, forwardHold: -126.14, aftHold: 170.53, bulk: 282.94 },
  source: 'Measured on the PMDG 777F, MSFS 2024: ZFW CG shown in the EFB'
};

/** The original project's guess: a fixed fraction (0 to 1) of the CG range for each section. Used when nothing is measured. */
export const APPROXIMATE_ARMS: Record<string, number> = { mainDeck: 0.5, forwardHold: 0.3, aftHold: 0.7, bulk: 0.85 };

export const APPROXIMATE_SOURCE = 'Approximation (not measured for this aircraft)';

/** CG of the zero fuel weight in % MAC for a list of ULDs ({ section, weight }). */
export const calculateZfwCg = (ulds: Array<{ section?: string; weight?: number }>, config: any): number => {
  const model: CgModel | undefined = config?.cgModel;

  if (model?.kind === 'measured' && model.base) {
    let weight = model.base.weight;
    let moment = model.base.weight * model.base.cg;
    for (const uld of ulds) {
      const arm = model.arms[uld.section || ''];
      if (arm === undefined) continue;
      weight += uld.weight || 0;
      moment += (uld.weight || 0) * arm;
    }
    return moment / weight;
  }

  // approximation: a weighted average of fixed fractions, spread over the aircraft's CG range
  const range = config?.cgRange || { forward: 14, aft: 44 };
  let total = 0;
  let moment = 0;
  for (const uld of ulds) {
    total += uld.weight || 0;
    moment += (uld.weight || 0) * (APPROXIMATE_ARMS[uld.section || ''] ?? 0.5);
  }
  if (total === 0) return config?.cgTarget ?? 28;
  return range.forward + (moment / total) * (range.aft - range.forward);
};

/**
 * ZFW CG limits that depend on the weight (Boeing 777F). Read by eye from the PMDG 777F EFB
 * "Performance Envelope" (orange ZFW polygon), so good to about +-0.5 % MAC: the aft limit is
 * about 45 at every weight, the forward limit runs from about 14.5 at the empty weight to about
 * 17.0 at the maximum ZFW.
 */
export interface CgEnvelope {
  /** weights (kg) the forward limit is given at: the empty weight and the maximum ZFW */
  lowWeight: number;
  highWeight: number;
  forwardLow: number;
  forwardHigh: number;
  aft: number;
  source: string;
}

export const PMDG_777F_ENVELOPE: CgEnvelope = {
  lowWeight: 144552,
  highWeight: 144552 + 102000,
  forwardLow: 14.5,
  forwardHigh: 17.0,
  aft: 45,
  source: 'Read from the PMDG 777F EFB envelope, +-0.5 PCT MAC'
};

/** The forward and aft CG limits for this load: by ZFW when the aircraft has an envelope, else the fixed range. */
export const cgLimits = (ulds: Array<{ weight?: number }>, config: any): { forward: number; aft: number } => {
  const env: CgEnvelope | undefined = config?.cgEnvelope;
  if (!env || !config?.cgModel?.base) return config?.cgRange;
  const zfw = config.cgModel.base.weight + ulds.reduce((n, u) => n + (u.weight || 0), 0);
  const t = Math.min(1, Math.max(0, (zfw - env.lowWeight) / (env.highWeight - env.lowWeight)));
  return { forward: Math.round((env.forwardLow + t * (env.forwardHigh - env.forwardLow)) * 10) / 10, aft: env.aft };
};

/** Where the CG number comes from, for the screen and the documents. */
export const cgSource = (config: any): string => (config?.cgModel?.kind === 'measured' ? config.cgModel.source : APPROXIMATE_SOURCE);
export const cgIsMeasured = (config: any): boolean => config?.cgModel?.kind === 'measured';

// ---------------------------------------------------------------------------------------------
// TOW and LW CG: the CG of the ZFW plus the fuel.
//
// The CG is a weight-averaged position, so the fuel only has to be known as a moment. It is
// measured with no cargo: the CG of the empty aircraft at several fuel levels gives the moment of
// the fuel, M(f) = (base + f) * CG(f) - base * baseCG, and any load follows from
// CG = (ZFW * ZFW CG + M(f)) / (ZFW + f). The moment is interpolated between the measured levels,
// so the order the tanks fill in (wings first, then the center) is in the table and no arm per
// tank is assumed. Beyond the last level the last moment is used.
// ---------------------------------------------------------------------------------------------

export interface FuelCgPoint { fuel: number; cg: number }
export interface FuelCgTable { points: FuelCgPoint[]; source: string }

/** Moment of the fuel (kg x % MAC) for an aircraft with the given base, from the empty-aircraft readings. */
export const fuelMoment = (table: FuelCgTable, base: { weight: number; cg: number }, fuel: number): number => {
  const moments = [{ fuel: 0, m: 0 }, ...[...table.points].sort((a, b) => a.fuel - b.fuel)
    .map(p => ({ fuel: p.fuel, m: (base.weight + p.fuel) * p.cg - base.weight * base.cg }))];
  if (fuel <= 0) return 0;
  const last = moments[moments.length - 1];
  if (fuel >= last.fuel) return last.m;
  const i = moments.findIndex(p => p.fuel >= fuel);
  const a = moments[i - 1], b = moments[i];
  return a.m + ((fuel - a.fuel) / (b.fuel - a.fuel)) * (b.m - a.m);
};

/** CG (% MAC) with this much fuel on board, or null when the aircraft has no measured fuel table. */
export const calculateCgWithFuel = (ulds: Array<{ section?: string; weight?: number }>, fuel: number, config: any): number | null => {
  const model: CgModel | undefined = config?.cgModel;
  const table: FuelCgTable | undefined = config?.fuelCg;
  if (model?.kind !== 'measured' || !model.base || !table || table.points.length === 0) return null;
  const zfw = model.base.weight + ulds.reduce((n, u) => n + (model.arms[u.section || ''] === undefined ? 0 : (u.weight || 0)), 0);
  const moment = zfw * calculateZfwCg(ulds, config) + fuelMoment(table, model.base, fuel);
  return moment / (zfw + fuel);
};

/** 777F: takeoff CG shown in the PMDG EFB with no cargo, at each fuel load (kg). The wings fill first and the
 * center tank starts at 64,668 kg, which is where the CG stops moving aft and starts to move forward. */
export const PMDG_777F_FUEL: FuelCgTable = {
  source: 'Measured on the PMDG 777F, MSFS 2024: takeoff CG shown in the EFB',
  points: [
    { fuel: 10000, cg: 23.5 }, { fuel: 30000, cg: 24.4 }, { fuel: 50000, cg: 25.1 }, { fuel: 58000, cg: 25.4 },
    { fuel: 62000, cg: 25.5 }, { fuel: 64000, cg: 25.6 }, { fuel: 66000, cg: 25.4 }, { fuel: 68000, cg: 25.1 },
    { fuel: 70000, cg: 24.8 }, { fuel: 90000, cg: 22.4 }, { fuel: 110000, cg: 20.5 }, { fuel: 130000, cg: 18.8 },
    { fuel: 145543, cg: 17.6 },
  ],
};
