// The loading positions of the aircraft as a grid, with what sits in each one.
// Pure so the layout can be tested; PositionMap.tsx draws it.
//
// Seen from above with the nose on the left: side R is the top lane, side L the bottom lane.
// A position with no side (a hold pallet "11P", the tail position "R", BULK) spans both lanes.

import { positionRow } from './Adjacency';

export type Lane = 'top' | 'bottom' | 'both';

export interface MapCell {
  position: string;
  lane: Lane;
  uld: any | null;
}

export interface MapColumn {
  row: string;
  cells: MapCell[];
}

export interface MapSection {
  key: string;
  name: string;
  columns: MapColumn[];
  occupied: number;
  total: number;
}

const SECTION_ORDER = ['mainDeck', 'forwardHold', 'aftHold', 'bulk'];

export const laneOf = (position: string): Lane => {
  if (position.length < 2 || positionRow(position) === position) return 'both';
  const side = position[position.length - 1];
  return side === 'R' ? 'top' : side === 'L' ? 'bottom' : 'both';
};

export const buildPositionMap = (config: any, ulds: any[]): MapSection[] => {
  const sections: MapSection[] = [];
  for (const key of SECTION_ORDER) {
    const section = config?.sections?.[key];
    if (!section) continue;
    const inSection = ulds.filter(u => u.section === key);
    const columns: MapColumn[] = [];
    for (const position of section.positions) {
      const row = positionRow(position);
      let column = columns.find(c => c.row === row);
      if (!column) { column = { row, cells: [] }; columns.push(column); }
      column.cells.push({ position, lane: laneOf(position), uld: inSection.find(u => u.position === position) || null });
    }
    const cells = columns.flatMap(c => c.cells);
    sections.push({ key, name: section.name, columns, occupied: cells.filter(c => c.uld).length, total: cells.length });
  }
  return sections;
};

/** How a ULD is shown: by what makes it special, most important first. */
export const cellKind = (uld: any | null): 'empty' | 'dg' | 'animal' | 'temp' | 'general' => {
  if (!uld) return 'empty';
  if (uld.hazmat) return 'dg';
  if (uld.category === 'live_animals') return 'animal';
  if (uld.temp_controlled) return 'temp';
  return 'general';
};

// ---------------------------------------------------------------------------------------------
// Dropping a ULD on a position (drag and drop on the map)
// ---------------------------------------------------------------------------------------------

import { getAircraftConfig } from './AircraftData';
import { planMove } from './MoveEngine';

export interface DropPlan {
  /** 'move' to an empty position, 'swap' with the occupant, 'invalid' when the rules refuse it, 'same' when nothing changes */
  verdict: 'move' | 'swap' | 'invalid' | 'same';
  reason?: string;
  plan?: any;
}

/** What would happen if `uld` were dropped on `position` of `section`: the same rules as the editor dialog. */
export const planDrop = (ulds: any[], uld: any, section: string, position: string, aircraftType: string, enabledRules: any = null): DropPlan => {
  if (uld.section === section && uld.position === position) return { verdict: 'same' };
  if (uld.locked) return { verdict: 'invalid', reason: 'This ULD is locked' };
  const config = getAircraftConfig(aircraftType);
  const target = config.sections[section];
  if (!target) return { verdict: 'invalid', reason: 'Unknown section' };
  const plan = planMove(ulds, { ...uld, section, section_name: target.name, position }, aircraftType, enabledRules);
  if (!plan.ok) return { verdict: 'invalid', reason: plan.error };
  return { verdict: plan.swapped ? 'swap' : 'move', plan };
};
