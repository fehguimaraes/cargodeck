import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { getAircraftConfig } from './AircraftData';
import { buildPositionMap, laneOf, cellKind } from './PositionLayout';

const load = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 80000, payloadUnit: 'KG', seed: 'CD8-ABCDEF01' });
const config = getAircraftConfig('B77F');

describe('position map', () => {
  const map = buildPositionMap(config, load.ulds);
  it('has every position of every section once, and every ULD in one of them', () => {
    expect(map.map(s => s.key)).toEqual(['mainDeck', 'forwardHold', 'aftHold', 'bulk']);
    for (const s of map) expect(s.total).toBe(config.sections[s.key].positions.length);
    expect(map.reduce((n, s) => n + s.occupied, 0)).toBe(load.ulds.length);
  });
  it('groups main deck positions in rows and gives the tail position both lanes', () => {
    const main = map[0];
    expect(main.columns[0].row).toBe('A');
    expect(main.columns[0].cells.map(c => c.position)).toEqual(['AL', 'AR']);
    expect(main.columns.at(-1)!.cells).toHaveLength(1);
    expect(main.columns.at(-1)!.cells[0].lane).toBe('both');
  });
  it('lanes: R top, L bottom, pallet positions both', () => {
    expect(laneOf('AR')).toBe('top');
    expect(laneOf('11L')).toBe('bottom');
    expect(laneOf('11P')).toBe('both');
    expect(laneOf('BULK')).toBe('both');
  });
  it('kinds', () => {
    expect(cellKind(null)).toBe('empty');
    expect(cellKind({ hazmat: true })).toBe('dg');
    expect(cellKind({ category: 'live_animals' })).toBe('animal');
    expect(cellKind({ temp_controlled: true })).toBe('temp');
    expect(cellKind({})).toBe('general');
  });
});
