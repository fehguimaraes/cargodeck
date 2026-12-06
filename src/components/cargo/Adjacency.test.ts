import { describe, it, expect } from 'vitest';
import { AIRCRAFT_CONFIGS } from './AircraftData';
import { arePositionsAdjacent, areUldsAdjacent, positionDistance } from './Adjacency';
import { validateCargoLoad } from './ValidationEngine';

const b777 = AIRCRAFT_CONFIGS['B77F'];

describe('main deck (side-paired rows)', () => {
  const deck = b777.sections.mainDeck;

  it('treats the opposite side of the same row as adjacent', () => {
    expect(arePositionsAdjacent(deck, '5L', '5R')).toBe(true);
  });

  it('treats the next and previous rows as adjacent, including diagonals', () => {
    expect(arePositionsAdjacent(deck, '5L', '6L')).toBe(true);
    expect(arePositionsAdjacent(deck, '5L', '6R')).toBe(true);
    expect(arePositionsAdjacent(deck, '5L', '4R')).toBe(true);
  });

  it('does not treat rows two or more apart as adjacent', () => {
    expect(arePositionsAdjacent(deck, '5L', '7L')).toBe(false);
    expect(arePositionsAdjacent(deck, '5L', '7R')).toBe(false);
    expect(arePositionsAdjacent(deck, '1L', '10R')).toBe(false);
  });

  it('handles two-digit rows', () => {
    expect(arePositionsAdjacent(deck, '9R', '10L')).toBe(true);
    expect(arePositionsAdjacent(deck, '10L', '10R')).toBe(true);
  });
});

describe('lower holds (rows of two half-width positions)', () => {
  const hold = b777.sections.forwardHold; // rows 11 12 13 14 21 22 23 24, each with an L and an R

  it('treats the other side of the same row, and the next row, as adjacent', () => {
    expect(arePositionsAdjacent(hold, '11L', '11R')).toBe(true);
    expect(arePositionsAdjacent(hold, '11L', '12L')).toBe(true);
    expect(arePositionsAdjacent(hold, '11L', '12R')).toBe(true);
  });

  it('treats consecutive rows as adjacent even across the 14 -> 21 numbering jump', () => {
    expect(arePositionsAdjacent(hold, '14L', '21L')).toBe(true);
    expect(arePositionsAdjacent(hold, '21R', '14L')).toBe(true);
  });

  it('does not treat rows that merely look close as adjacent', () => {
    expect(arePositionsAdjacent(hold, '12L', '21L')).toBe(false);
    expect(arePositionsAdjacent(hold, '11L', '13L')).toBe(false);
    expect(arePositionsAdjacent(hold, '11L', '24R')).toBe(false);
  });

  it('says how many positions apart two ULDs are', () => {
    expect(positionDistance(hold, '22L', '22R')).toBe(0);
    expect(positionDistance(hold, '22L', '24R')).toBe(2);
    expect(positionDistance(hold, '21L', '24L')).toBe(3);
    expect(positionDistance(hold, '22L', '99L')).toBeNull();
  });
});

describe('edge cases', () => {
  it('is never adjacent to itself', () => {
    expect(arePositionsAdjacent(b777.sections.mainDeck, '5L', '5L')).toBe(false);
    expect(arePositionsAdjacent(b777.sections.bulk, 'BULK', 'BULK')).toBe(false);
  });

  it('ignores positions that are not in the section', () => {
    expect(arePositionsAdjacent(b777.sections.forwardHold, '11L', '99L')).toBe(false);
    expect(arePositionsAdjacent(b777.sections.mainDeck, '5L', '99R')).toBe(false);
    expect(arePositionsAdjacent(undefined, '11L', '12L')).toBe(false);
  });

  it('never makes ULDs of different sections adjacent', () => {
    const fwd = { section: 'forwardHold', position: '14L' };
    const aft = { section: 'aftHold', position: '31L' };
    expect(areUldsAdjacent(b777, fwd, aft)).toBe(false);
  });
});

describe('every aircraft', () => {
  for (const [code, config] of Object.entries(AIRCRAFT_CONFIGS)) {
    it(`${code}: hold neighbours are the same or consecutive rows`, () => {
      for (const key of ['forwardHold', 'aftHold']) {
        const section = config.sections[key];
        if (!section) continue;
        const rows = [...new Set<string>(section.positions.map(p => p.replace(/\D/g, '')))];
        const row = (p: string) => rows.indexOf(p.replace(/\D/g, ''));
        section.positions.forEach(a => {
          section.positions.forEach(b => {
            const expected = a !== b && Math.abs(row(a) - row(b)) <= 1;
            expect(arePositionsAdjacent(section, a, b), `${code} ${key} ${a}/${b}`).toBe(expected);
          });
        });
      }
    });

    it(`${code}: holds take containers and refrigerated containers only, in half-width positions`, () => {
      for (const key of ['forwardHold', 'aftHold']) {
        const section = config.sections[key];
        if (!section) continue;
        for (const p of section.positions) expect(p, `${code} ${key}`).toMatch(/^\d+[LR]$/);
        expect(section.uldTypes).not.toContain('LD7');
        expect(section.uldTypes).toContain('RKN');
      }
      expect(config.sections.mainDeck.uldTypes).toContain('RAP');
    });

    it(`${code}: main deck neighbours are the same or consecutive rows`, () => {
      const section = config.sections.mainDeck;
      const row = (p) => Number(p.replace(/\D/g, ''));
      section.positions.forEach(a => {
        section.positions.forEach(b => {
          const expected = a !== b && Math.abs(row(a) - row(b)) <= 1;
          expect(arePositionsAdjacent(section, a, b), `${code} ${a}/${b}`).toBe(expected);
        });
      });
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
    uld_id: id, uld_type: 'LD3', section, section_name: section, position,
    weight: 500, tare_weight: 70, category: 'general_freight', flags: [], ...extra
  });
  const cold = (id, section, position) => uld(id, section, position, { category: 'pharmaceuticals', temp_controlled: true });
  const electronics = (id, section, position) => uld(id, section, position, { category: 'electronics' });
  const flagged = (ulds) => validateCargoLoad(ulds, { aircraftConfig: b777 }).infos.some(i => i.ruleId === 'coldChainProximity');

  it('flags neighbours across the 14 -> 21 jump', () => {
    expect(flagged([cold('C', 'forwardHold', '14L'), electronics('E', 'forwardHold', '21L')])).toBe(true);
  });

  it('no longer flags positions that only look close', () => {
    expect(flagged([cold('C', 'forwardHold', '12L'), electronics('E', 'forwardHold', '21L')])).toBe(false);
  });

  it('flags a diagonal neighbour on the main deck', () => {
    expect(flagged([cold('C', 'mainDeck', '5L'), electronics('E', 'mainDeck', '6R')])).toBe(true);
  });

  it('stays quiet when no aircraft layout is available', () => {
    const res = validateCargoLoad([cold('C', 'forwardHold', '11L'), electronics('E', 'forwardHold', '12L')]);
    expect(res.infos.some(i => i.ruleId === 'coldChainProximity')).toBe(false);
  });
});
