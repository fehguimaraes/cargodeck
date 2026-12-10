import { describe, it, expect } from 'vitest';
import { AIRCRAFT_CONFIGS, ULD_TYPES } from './AircraftData';
import { arePositionsAdjacent, areUldsAdjacent, positionDistance, positionRow, sectionRows } from './Adjacency';
import { validateCargoLoad } from './ValidationEngine';

const b777 = AIRCRAFT_CONFIGS['B77F'];

describe('main deck (lettered rows)', () => {
  const deck = b777.sections.mainDeck; // AL AR, BL BR ... PL PR, then a single R at the tail

  it('has the 27 positions of a 777F', () => {
    expect(deck.positions).toHaveLength(27);
    expect(deck.positions[0]).toBe('AL');
    expect(deck.positions.at(-1)).toBe('R');
  });

  it('treats the opposite side of the same row as adjacent', () => {
    expect(arePositionsAdjacent(deck, 'EL', 'ER')).toBe(true);
  });

  it('treats the next and previous rows as adjacent, including diagonals', () => {
    expect(arePositionsAdjacent(deck, 'EL', 'FL')).toBe(true);
    expect(arePositionsAdjacent(deck, 'EL', 'FR')).toBe(true);
    expect(arePositionsAdjacent(deck, 'EL', 'DR')).toBe(true);
  });

  it('does not treat rows two or more apart as adjacent', () => {
    expect(arePositionsAdjacent(deck, 'EL', 'GL')).toBe(false);
    expect(arePositionsAdjacent(deck, 'EL', 'GR')).toBe(false);
    expect(arePositionsAdjacent(deck, 'AL', 'PR')).toBe(false);
  });

  it('follows the order of the list, not the alphabet (there is no I, N or O row)', () => {
    expect(arePositionsAdjacent(deck, 'HR', 'JL')).toBe(true);
    expect(arePositionsAdjacent(deck, 'ML', 'PL')).toBe(true);
  });

  it('puts the tail position next to the last row only', () => {
    expect(arePositionsAdjacent(deck, 'PL', 'R')).toBe(true);
    expect(arePositionsAdjacent(deck, 'PR', 'R')).toBe(true);
    expect(arePositionsAdjacent(deck, 'ML', 'R')).toBe(false);
  });
});

describe('numbered main decks (the other aircraft)', () => {
  const deck = AIRCRAFT_CONFIGS['B748'].sections.mainDeck;
  it('treats the same and the next row as adjacent', () => {
    expect(arePositionsAdjacent(deck, '5L', '5R')).toBe(true);
    expect(arePositionsAdjacent(deck, '5L', '6R')).toBe(true);
    expect(arePositionsAdjacent(deck, '5L', '7L')).toBe(false);
    expect(arePositionsAdjacent(deck, '9R', '10L')).toBe(true);
  });
});

describe('lower holds (a pallet or two containers per row)', () => {
  const hold = b777.sections.forwardHold; // rows 11 12 13 21 22 23

  it('has the rows of the 777F reference layout', () => {
    expect(sectionRows(hold)).toEqual(['11', '12', '13', '21', '22', '23']);
    expect(sectionRows(b777.sections.aftHold)).toEqual(['31', '32', '41', '42']);
  });

  it('puts the pallet and the container positions of a row in the same row', () => {
    expect(positionRow('11P')).toBe('11');
    expect(positionRow('11L')).toBe('11');
    expect(positionRow('11R')).toBe('11');
    expect(positionRow('AL')).toBe('A');
    expect(positionRow('BULK')).toBe('BULK');
  });

  it('treats the other side of the same row, and the next row, as adjacent', () => {
    expect(arePositionsAdjacent(hold, '11L', '11R')).toBe(true);
    expect(arePositionsAdjacent(hold, '11L', '12L')).toBe(true);
    expect(arePositionsAdjacent(hold, '11P', '12R')).toBe(true);
  });

  it('treats consecutive rows as adjacent even across the 13 -> 21 numbering jump', () => {
    expect(arePositionsAdjacent(hold, '13L', '21L')).toBe(true);
    expect(arePositionsAdjacent(hold, '21P', '13R')).toBe(true);
  });

  it('does not treat rows that merely look close as adjacent', () => {
    expect(arePositionsAdjacent(hold, '12L', '21L')).toBe(false);
    expect(arePositionsAdjacent(hold, '11L', '13L')).toBe(false);
    expect(arePositionsAdjacent(hold, '11L', '23R')).toBe(false);
  });

  it('says how many rows apart two ULDs are', () => {
    expect(positionDistance(hold, '22L', '22R')).toBe(0);
    expect(positionDistance(hold, '21L', '23R')).toBe(2);
    expect(positionDistance(hold, '11L', '23L')).toBe(5);
    expect(positionDistance(hold, '22L', '99L')).toBeNull();
  });
});

describe('edge cases', () => {
  it('is never adjacent to itself', () => {
    expect(arePositionsAdjacent(b777.sections.mainDeck, 'EL', 'EL')).toBe(false);
    expect(arePositionsAdjacent(b777.sections.bulk, 'BULK', 'BULK')).toBe(false);
  });

  it('ignores positions that are not in the section', () => {
    expect(arePositionsAdjacent(b777.sections.forwardHold, '11P', '99P')).toBe(false);
    expect(arePositionsAdjacent(b777.sections.mainDeck, 'EL', '99R')).toBe(false);
    expect(arePositionsAdjacent(undefined, '11L', '12L')).toBe(false);
  });

  it('never makes ULDs of different sections adjacent', () => {
    const fwd = { section: 'forwardHold', position: '13L' };
    const aft = { section: 'aftHold', position: '31L' };
    expect(areUldsAdjacent(b777, fwd, aft)).toBe(false);
  });
});

describe('every aircraft', () => {
  for (const [code, config] of Object.entries(AIRCRAFT_CONFIGS)) {
    it(`${code}: neighbours are the same or consecutive rows, in every section`, () => {
      for (const section of Object.values<any>(config.sections)) {
        const rows = sectionRows(section);
        section.positions.forEach(a => {
          section.positions.forEach(b => {
            const expected = a !== b && Math.abs(rows.indexOf(positionRow(a)) - rows.indexOf(positionRow(b))) <= 1;
            expect(arePositionsAdjacent(section, a, b), `${code} ${a}/${b}`).toBe(expected);
          });
        });
      }
    });

    it(`${code}: every hold row is a pallet position and a container pair, and containers never get a pallet position`, () => {
      for (const key of ['forwardHold', 'aftHold']) {
        const section = config.sections[key];
        if (!section) continue;
        expect(section.rowLayout, `${code} ${key}`).toBe(true);
        for (const row of sectionRows(section)) {
          expect(section.positions, `${code} ${key} ${row}`).toEqual(expect.arrayContaining([`${row}P`, `${row}L`, `${row}R`]));
        }
        for (const type of section.uldTypes) expect(['pallet', 'container'], type).toContain(ULD_TYPES[type].kind);
        expect(section.uldTypes).toContain('RKN');
      }
      expect(config.sections.mainDeck.uldTypes).toContain('RAP');
    });

    it(`${code}: the bulk compartment has no neighbours`, () => {
      const bulk = config.sections.bulk;
      for (const a of bulk.positions) for (const b of bulk.positions) {
        expect(arePositionsAdjacent(bulk, a, b)).toBe(false);
      }
    });
  }
});

describe('cold chain rule uses the aircraft layout', () => {
  const uld = (id, section, position, extra = {}) => ({
    uld_id: id, uld_type: 'AKE', section, section_name: section, position,
    weight: 500, tare_weight: 70, category: 'general_freight', flags: [], ...extra
  });
  const cold = (id, section, position) => uld(id, section, position, { category: 'pharmaceuticals', temp_controlled: true });
  const electronics = (id, section, position) => uld(id, section, position, { category: 'electronics' });
  const flagged = (ulds) => validateCargoLoad(ulds, { aircraftConfig: b777 }).infos.some(i => i.ruleId === 'coldChainProximity');

  it('flags neighbours across the 13 -> 21 jump', () => {
    expect(flagged([cold('C', 'forwardHold', '13L'), electronics('E', 'forwardHold', '21L')])).toBe(true);
  });

  it('no longer flags positions that only look close', () => {
    expect(flagged([cold('C', 'forwardHold', '12L'), electronics('E', 'forwardHold', '21L')])).toBe(false);
  });

  it('flags a diagonal neighbour on the main deck', () => {
    expect(flagged([cold('C', 'mainDeck', 'EL'), electronics('E', 'mainDeck', 'FR')])).toBe(true);
  });

  it('stays quiet when no aircraft layout is available', () => {
    const res = validateCargoLoad([cold('C', 'forwardHold', '11L'), electronics('E', 'forwardHold', '12L')]);
    expect(res.infos.some(i => i.ruleId === 'coldChainProximity')).toBe(false);
  });
});
