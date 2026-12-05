// Which positions of a cargo compartment are physically next to each other.
//
// Positions are never judged from their numbers alone (hold positions go 11P, 12P, 13P, 14P, 21P...,
// so 14P and 21P are neighbours although the numbers are 7 apart). Instead:
//  - side-paired layouts (main deck: 1L, 1R, 2L, 2R...) are neighbours when their rows are the same
//    or consecutive, so the opposite side and the diagonals count;
//  - single-file layouts (lower holds) are neighbours when they are consecutive in the section's
//    `positions` list, which is the physical order the aircraft data lists them in.

const SIDE_PAIRED = /^(\d+)[LR]$/;

export const arePositionsAdjacent = (section, posA: string, posB: string): boolean => {
  if (!section?.positions || posA === posB) return false;

  const a = SIDE_PAIRED.exec(posA);
  const b = SIDE_PAIRED.exec(posB);
  if (a && b) {
    if (!section.positions.includes(posA) || !section.positions.includes(posB)) return false;
    return Math.abs(Number(a[1]) - Number(b[1])) <= 1;
  }

  const indexA = section.positions.indexOf(posA);
  const indexB = section.positions.indexOf(posB);
  if (indexA < 0 || indexB < 0) return false;
  return Math.abs(indexA - indexB) <= 1;
};

/** Same compartment and next to each other. `config` is an entry of AIRCRAFT_CONFIGS. */
export const areUldsAdjacent = (config, a, b): boolean =>
  a.section === b.section && arePositionsAdjacent(config?.sections?.[a.section], a.position, b.position);
