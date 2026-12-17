// What the air of a compartment has to do for the cargo in it.
//
// Each compartment of the 777F has one temperature setting, and the air conditioning cannot go
// below +4 C. So cargo that needs less than that (fresh fish on ice, sashimi, frozen goods) is
// never served by the compartment: it travels with its own cooling (insulated packaging with
// gel packs or ice, an active refrigerated unit, or dry ice) and does not care where it sits.
// The rest (cool-chain medicines, live animals) depends on the compartment air, so two units
// that need different temperatures cannot share a compartment.
//
// Data meant for review: the ranges are the ones in CargoCategories.ts and Refrigeration.ts.
// Changing them changes what a seed generates (bump DATA_VERSION).

/** The lowest and highest temperature the cargo air conditioning of the 777F can be set to, in C. */
export const COMPARTMENT_MIN_C = 4;
export const COMPARTMENT_MAX_C = 27;
/** Two ranges share a compartment only if they overlap by at least this much, in C. */
export const MIN_OVERLAP_C = 2;

export interface TempRange { min: number; max: number }

/** "+2°C to +8°C", "-18°C or below", "0°C to +4°C": the numbers in a temperature range. */
export const parseRange = (text?: string | null): TempRange | null => {
  if (!text) return null;
  const nums = (String(text).match(/[-+]?\d+(?:\.\d+)?/g) || []).map(Number);
  if (nums.length === 0) return null;
  if (/or below|and below|max/i.test(text) || nums.length === 1) return { min: -Infinity, max: nums[0] };
  return { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]) };
};

/**
 * The range the compartment air has to hold for a requirement, or null when the compartment
 * cannot serve it (needs at most +4 C: the cargo carries its own cooling) or there is none.
 */
export const airRange = (text?: string | null): TempRange | null => {
  const r = parseRange(text);
  if (!r || r.max <= COMPARTMENT_MIN_C) return null;
  return { min: Math.max(r.min, COMPARTMENT_MIN_C), max: Math.min(r.max, COMPARTMENT_MAX_C) };
};

/** Does the cargo of a requirement carry its own cooling because the air cannot go that low? */
export const needsOwnCooling = (text?: string | null): boolean => {
  const r = parseRange(text);
  return !!r && r.max <= COMPARTMENT_MIN_C;
};

const iceKg = (u: any): number =>
  (u.dg_items || []).filter((l: any) => l.un === 'UN1845').reduce((n: number, l: any) => n + (l.totalNet || 0), 0);

/** The range of the air this unit depends on, or null if it carries its own cooling or needs none. */
export const uldAirRange = (u: any): TempRange | null => {
  if (!u?.temp_requirement || u.active_cooling || iceKg(u) > 0) return null;
  return airRange(u.temp_requirement);
};

const overlap = (a: TempRange, b: TempRange): TempRange => ({ min: Math.max(a.min, b.min), max: Math.min(a.max, b.max) });
const width = (r: TempRange) => r.max - r.min;

/** Can a unit that needs `range` share a compartment that already has to hold `current`? */
export const fitsRange = (range: TempRange | null, current: TempRange | null): boolean =>
  !range || !current || width(overlap(range, current)) >= MIN_OVERLAP_C;

/** Add a requirement to what a compartment has to hold. */
export const mergeRange = (range: TempRange, current: TempRange | null): TempRange => (current ? overlap(range, current) : range);

export interface CompartmentTemp {
  key: string;
  name: string;
  /** what the air has to hold for the units that depend on it, or null if none does */
  range: TempRange | null;
  /** the temperature to set, in whole degrees; null when there is none or the units conflict */
  setpoint: number | null;
  conflict: boolean;
  /** the units that depend on the air, by ULD id, with the range each one needs */
  dependent: { uld: string; position: string; range: TempRange; text: string }[];
  /** units that carry their own cooling (nothing to set, but worth a line) */
  ownCooling: number;
}

export const formatRange = (r: TempRange): string => {
  const f = (n: number) => `${n > 0 ? '+' : ''}${n}`;
  return `${f(r.min)}/${f(r.max)}C`;
};

/** The temperature picture of every compartment, in the order of the aircraft's sections. */
export const compartmentTemps = (ulds: any[], config: any): CompartmentTemp[] => {
  const sections = Object.entries(config?.sections || {}) as [string, any][];
  return sections.map(([key, sec]) => {
    const inside = ulds.filter(u => u.section === key);
    const dependent = inside.flatMap(u => {
      const range = uldAirRange(u);
      return range ? [{ uld: u.uld_id, position: u.position, range, text: u.temp_requirement as string }] : [];
    });
    const ownCooling = inside.filter(u => !uldAirRange(u) && (needsOwnCooling(u.temp_requirement) || u.active_cooling || iceKg(u) > 0)).length;
    let range: TempRange | null = null;
    for (const d of dependent) range = mergeRange(d.range, range);
    const conflict = !!range && width(range) < MIN_OVERLAP_C;
    const setpoint = range && !conflict ? Math.round((range.min + range.max) / 2) : null;
    return { key, name: String(sec.name || key), range: conflict ? null : range, setpoint, conflict, dependent, ownCooling };
  });
};
