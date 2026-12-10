// Stabilizer trim readings from the PMDG 777F EFB. NOT USED BY ANY DOCUMENT: the trim is part of the
// takeoff calculation (SimBrief TLR / the crew's own performance), so the Loadsheet does not print it.
// The readings are kept here for a model to be built when it is worth it.
//
// The EFB takes TOW, CG and flap as inputs and gives the trim in units, in steps of 0.25. Fuel and the
// cargo layout do not matter, only those three numbers. The trim falls roughly linearly with the CG
// (about -0.27 per 1 % MAC at 300 t and -0.18 at 200 t) and rises with the weight.
//
// STILL TO MEASURE (CG 17, 23 and 30 % each is enough, the curves are almost straight):
//   flap 5:  TOW 250000 and 350000 (or the highest the EFB accepts)
//   flap 15 and flap 20: TOW 200000 and 300000

export interface TrimReading { tow: number; flaps: number; cg: number; trim: number }

const series = (tow: number, flaps: number, trims: number[], firstCg = 17): TrimReading[] =>
  trims.map((trim, i) => ({ tow, flaps, cg: firstCg + i, trim }));

export const PMDG_777F_TRIM_READINGS: TrimReading[] = [
  ...series(300000, 5, [7.5, 7.25, 7, 6.75, 6.5, 6.25, 6, 5.75, 5.5, 5.25, 4.75, 4.5, 4.25, 4]),
  ...series(200000, 5, [4.75, 4.5, 4.25, 4, 3.75, 3.75, 3.5, 3.25, 3, 3, 2.75, 2.75, 2.5, 2.5]),
];
