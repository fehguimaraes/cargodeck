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

import { planDrop } from './PositionLayout';

describe('planDrop', () => {
  const ulds = load.ulds;
  const main = ulds.filter(u => u.section === 'mainDeck');
  const a = main[0];
  const b = main[1];
  const empty = main[2].position;
  const without = ulds.filter(u => u !== main[2]);
  it('same position changes nothing', () => expect(planDrop(ulds, a, a.section, a.position, 'B77F').verdict).toBe('same'));
  it('an empty position is a move', () => {
    const r = planDrop(without, a, 'mainDeck', empty, 'B77F');
    expect(r.verdict).toBe('move');
    expect(r.plan.updates[0].position).toBe(empty);
  });
  it('an occupied position is a swap of the two', () => {
    const r = planDrop(ulds, a, 'mainDeck', b.position, 'B77F');
    expect(r.verdict).toBe('swap');
    expect(r.plan.updates.map(u => u.position).sort()).toEqual([a.position, b.position].sort());
  });
  it('a locked ULD cannot be dropped anywhere', () => {
    expect(planDrop(without, { ...a, locked: true }, 'mainDeck', empty, 'B77F').verdict).toBe('invalid');
  });
  it('a main deck pallet does not fit a hold position', () => {
    const r = planDrop(ulds, a, 'forwardHold', config.sections.forwardHold.positions[0], 'B77F');
    expect(r.verdict).toBe('invalid');
    expect(r.reason).toBeTruthy();
  });
});
