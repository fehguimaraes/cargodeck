// Which positions of a cargo compartment are physically next to each other.
//
// Positions are never judged from their numbers alone (hold rows go 11, 12, 13, 21, 22...,
// so rows 13 and 21 are neighbours although the numbers are 8 apart). Positions belong to rows:
//  - main deck rows are a left/right pair (1L, 1R, 2L...) or, on the 777F, lettered (AL, AR, BL...,
//    then a single R at the tail);
//  - a lower hold row holds a pallet ("11P") or two containers ("11L", "11R"), so those three
//    names are the same row;
//  - two positions are neighbours when their rows are the same or consecutive in the section's
//    `positions` list (the physical order the aircraft data lists them in), so the opposite side
//    and the diagonals count. Anything that is not part of a row (the bulk hold) is a row of its own.

const NUMBERED = /^(\d+)[PLR]$/;
const LETTERED = /^([A-Z])[LR]$/;

/** The row a position belongs to: "11P", "11L" and "11R" are row 11; "AL" and "AR" are row A. */
export const positionRow = (position: string): string => {
  const numbered = NUMBERED.exec(position);
  if (numbered) return numbered[1];
  const lettered = LETTERED.exec(position);
  if (lettered) return lettered[1];
  return position;
};

/** The section's rows in physical order. */
export const sectionRows = (section): string[] => {
  const rows: string[] = [];
  for (const position of section?.positions || []) {
    const row = positionRow(position);
    if (!rows.includes(row)) rows.push(row);
  }
  return rows;
};

/**
 * How many rows apart two positions are: 0 for the same row (or the same position), 1 for the
 * next row, and so on. null when they are not in this section.
 */
export const positionDistance = (section, posA: string, posB: string): number | null => {
  if (!section?.positions) return null;
  if (!section.positions.includes(posA) || !section.positions.includes(posB)) return null;
  const rows = sectionRows(section);
  return Math.abs(rows.indexOf(positionRow(posA)) - rows.indexOf(positionRow(posB)));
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
