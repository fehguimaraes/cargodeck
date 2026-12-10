// Repackaging: moving the contents of one ULD into a ULD of another type, which is how a
// dangerous goods package that has to be reachable in flight goes from a lower hold container to
// a main deck pallet (and the other way round). Pure functions, like MoveEngine.
//
// What stays: the cargo, its weight, its volume, the shipment, the dangerous goods lines.
// What changes: the unit (a new ULD number, its tare and its capacity) and where it sits.
// Not allowed: locked ULDs, units with active cooling (their contents are bound to the
// refrigerated unit), the bulk compartment, and a "repack" into the same type (that is a move).

import { getAircraftConfig, ULD_TYPES } from './AircraftData';
import { findOccupant, checkPosition, evaluateLoad, diffValidation, grossWeightOf } from './MoveEngine';
import { ownOwnerCode } from './ULDOwners';

export interface RepackTarget {
  type: string;
  section: string;
  position: string;
}

export interface RepackPlan {
  ok: boolean;
  error?: string;
  /** the unit the contents end up in */
  newUld?: any;
  nextUlds?: any[];
  before?: ReturnType<typeof evaluateLoad>;
  after?: ReturnType<typeof evaluateLoad>;
  diff?: ReturnType<typeof diffValidation>;
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** The ID of the new unit: same owner as the operator's own code when known, else as the old unit; a serial that does not clash. */
export const repackedId = (uld: any, type: string, taken: Set<string>, operator = ''): string => {
  const owner = ownOwnerCode(operator) || String(uld.uld_id).slice(-2);
  let serial = 10000 + (hash(`${uld.uld_id}>${type}`) % 90000);
  for (let id = `${type}${serial}${owner}`; ; id = `${type}${serial}${owner}`) {
    if (!taken.has(id)) return id;
    serial = serial >= 99999 ? 10000 : serial + 1;
  }
};

/** Why this ULD cannot be repacked at all, or null. */
export const repackBlocker = (uld: any): string | null => {
  if (uld.locked) return 'This ULD is locked';
  if (uld.uld_type === 'BULK') return 'Loose bulk is not in a unit';
  if (uld.active_cooling) return 'The contents depend on the refrigerated unit';
  return null;
};

export const planRepack = (
  ulds: any[], uld: any, target: RepackTarget, aircraftType: string,
  enabledRules: Record<string, boolean> | null = null, operator = ''
): RepackPlan => {
  const config = getAircraftConfig(aircraftType);
  const blocked = repackBlocker(uld);
  if (blocked) return { ok: false, error: blocked };
  if (!ulds.some(u => u.uld_id === uld.uld_id)) return { ok: false, error: 'ULD not found' };

  const spec = ULD_TYPES[target.type];
  const section = config.sections[target.section];
  if (!spec || spec.active) return { ok: false, error: `${target.type} is not a unit to repack into` };
  if (!section) return { ok: false, error: 'Unknown section' };
  if (target.type === uld.uld_type) return { ok: false, error: `Already a ${target.type}: move it instead` };
  if (!section.uldTypes.includes(target.type)) return { ok: false, error: `${target.type} is not accepted in ${section.name}` };
  if (!section.positions.includes(target.position)) return { ok: false, error: `Position ${target.position} does not exist in ${section.name}` };

  const volumeUsed = Number(uld.volume_used) || 0;
  if (volumeUsed > spec.volume) {
    return { ok: false, error: `The contents (${volumeUsed} m3) do not fit a ${target.type} (${spec.volume} m3)` };
  }
  const gross = (uld.weight || 0) + spec.tare;
  if (gross > spec.maxGross) return { ok: false, error: `Gross ${gross} kg exceeds the ${spec.maxGross} kg limit of a ${target.type}` };
  if (gross > section.maxUldWeight) return { ok: false, error: `Gross ${gross} kg exceeds the ${section.maxUldWeight} kg per-ULD limit of ${section.name}` };

  const others = ulds.filter(u => u.uld_id !== uld.uld_id);
  const occupant = findOccupant(others, target.section, target.position, uld.uld_id);
  if (occupant) return { ok: false, error: `${target.position} is taken by ${occupant.uld_id}` };

  const newUld = {
    ...uld,
    uld_id: repackedId(uld, target.type, new Set(ulds.map(u => u.uld_id)), operator),
    uld_type: target.type,
    uld_type_name: spec.name,
    section: target.section,
    section_name: section.name,
    position: target.position,
    tare_weight: spec.tare,
    gross_weight: Math.round(gross),
    volume: spec.volume,
    repacked_from: uld.uld_id
  };
  const place = checkPosition(newUld, target.section, target.position, others, config);
  if (!place.ok) return { ok: false, error: place.reason };

  const nextUlds = ulds.map(u => (u.uld_id === uld.uld_id ? newUld : u));
  const before = evaluateLoad(ulds, config, enabledRules);
  const after = evaluateLoad(nextUlds, config, enabledRules);
  return { ok: true, newUld, nextUlds, before, after, diff: diffValidation(before.validation, after.validation) };
};

/** Every unit type and free position this ULD's contents could go to (planRepack says yes to all of them). */
export const repackOptions = (ulds: any[], uld: any, aircraftType: string, operator = ''): RepackTarget[] => {
  if (repackBlocker(uld)) return [];
  const config = getAircraftConfig(aircraftType);
  const found: RepackTarget[] = [];
  for (const [section, def] of Object.entries<any>(config.sections)) {
    if (section === 'bulk') continue;
    for (const type of def.uldTypes) {
      for (const position of def.positions) {
        if (planRepack(ulds, uld, { type, section, position }, aircraftType, null, operator).ok) found.push({ type, section, position });
      }
    }
  }
  return found;
};

export { grossWeightOf };
