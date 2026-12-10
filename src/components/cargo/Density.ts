// Weight comes from volume: a ULD holds a volume of cargo at some density, and its weight is
// the product. The payload target decides the mix, not the other way round.
//
// Densities are "loaded" densities in kg per m3 of ULD volume, packing and voids included (see
// CARGO_CATEGORIES.density). Air cargo is priced at 167 kg/m3 (6000 cm3 per kg), which is also
// roughly what a freighter averages when it is full: parcels and garments are lighter, seafood,
// parts and machinery heavier. A freighter that is full of light cargo is "cubed out" (volume
// limited); one full of dense cargo reaches its weight limit before its volume.

import { CARGO_CATEGORIES } from './CargoCategories';
import type { Rng } from './Random';

/** How much of a ULD's usable volume a build fills. Not every pallet is built to the contour. */
export const FILL = { min: 0.82, max: 1.0 };
export const MEAN_FILL = (FILL.min + FILL.max) / 2;

/** A shipment's own density varies a little from piece to piece (+-). */
export const PIECE_JITTER = 0.05;

export const densityRange = (category: string) =>
  CARGO_CATEGORIES[category]?.density ?? { min: 130, max: 220 };

/** how fast a category stops suiting the needed density (in ln units: 0.35 is about 1.4x away) */
const FIT_SPREAD = 0.35;
const FIT_FLOOR = 0.35;

export const midDensity = (category: string) => {
  const { min, max } = densityRange(category);
  return (min + max) / 2;
};

/** A density for one shipment of this category. */
export const sampleDensity = (category: string, rng: Rng): number => {
  const { min, max } = densityRange(category);
  return min + rng.next() * (max - min);
};

/**
 * The average density the load needs to reach `target` kg with `volume` m3 of positions.
 * Slightly above the plain ratio, so the target is reached and the cap trims the excess
 * instead of the load falling short by chance.
 */
export const requiredDensity = (target: number, volume: number): number => {
  if (!(target > 0) || !(volume > 0)) return 0;
  return Math.min(450, Math.max(60, (target / (volume * MEAN_FILL)) * 1.15));
};

/**
 * How well a category suits the average density the load needs: 1 when its typical density
 * matches, falling off (to FIT_FLOOR) on either side. Multiplied into the category weight, so a heavy target
 * leans towards dense commodities and a light one towards parcels and garments, while the
 * route profile still decides what is possible at all.
 */
export const densityFit = (category: string, required: number): number => {
  if (!(required > 0)) return 1;
  const gap = Math.log(midDensity(category) / required);
  const fit = Math.exp(-(gap * gap) / (2 * FIT_SPREAD * FIT_SPREAD));
  // a floor: the route still decides the mix. A Dhaka-London flight stays full of garments and
  // simply cannot reach a heavy target; it is cubed out, as in real life.
  return FIT_FLOOR + (1 - FIT_FLOOR) * fit;
};
