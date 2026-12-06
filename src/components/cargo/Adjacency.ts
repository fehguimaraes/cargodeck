// Which positions of a cargo compartment are physically next to each other.
//
// Positions are never judged from their numbers alone (hold rows go 11, 12, 13, 14, 21...,
// so rows 14 and 21 are neighbours although the numbers are 7 apart). Instead:
//  - side-paired layouts (main deck and holds: 1L, 1R, 2L, 2R...) are neighbours when their rows are
//    the same or consecutive in the section's `positions` list, so the opposite side and the
//    diagonals count;
//  - any other layout is single file: neighbours when consecutive in the `positions` list, which is
//    the physical order the aircraft data lists them in.

const SIDE_PAIRED = /^(\d+)[LR]$/;

/** The section's rows in physical order (a row is a left/right pair). */
const rowsOf = (section): string[] => {
  const rows: string[] = [];
  for (const position of section.positions) {
    const match = SIDE_PAIRED.exec(position);
    if (match && !rows.includes(match[1])) rows.push(match[1]);
  }
  return rows;
};

/**
 * How many positions apart two positions are: 0 for the same row (or the same position), 1 for the
 * next row, and so on. null when they are not in this section.
 */
export const positionDistance = (section, posA: string, posB: string): number | null => {
  if (!section?.positions) return null;
  if (!section.positions.includes(posA) || !section.positions.includes(posB)) return null;
  const a = SIDE_PAIRED.exec(posA);
  const b = SIDE_PAIRED.exec(posB);
  if (a && b) {
    const rows = rowsOf(section);
    return Math.abs(rows.indexOf(a[1]) - rows.indexOf(b[1]));
  }
  return Math.abs(section.positions.indexOf(posA) - section.positions.indexOf(posB));
};

export const arePositionsAdjacent = (section, posA: string, posB: string): boolean => {
  if (posA === posB) return false;
  const distance = positionDistance(section, posA, posB);
  return distance !== null && distance <= 1;
};

/** Same compartment and next to each other. `config` is an entry of AIRCRAFT_CONFIGS. */
export const areUldsAdjacent = (config, a, b): boolean =>
  a.section === b.section && arePositionsAdjacent(config?.sections?.[a.section], a.position, b.position);

/** Same compartment: how many positions apart (0 = same row). null across compartments. */
export const uldDistance = (config, a, b): number | null =>
  a.section === b.section ? positionDistance(config?.sections?.[a.section], a.position, b.position) : null;
