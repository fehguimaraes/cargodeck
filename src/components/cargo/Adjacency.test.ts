import { describe, it, expect } from 'vitest';
import { AIRCRAFT_CONFIGS } from './AircraftData';
import { arePositionsAdjacent, areUldsAdjacent } from './Adjacency';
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

describe('lower holds (single file)', () => {
  const hold = b777.sections.forwardHold; // 11P 12P 13P 14P 21P 22P 23P 24P

  it('treats consecutive positions as adjacent, even across the 14P -> 21P numbering jump', () => {
    expect(arePositionsAdjacent(hold, '11P', '12P')).toBe(true);
    expect(arePositionsAdjacent(hold, '14P', '21P')).toBe(true);
    expect(arePositionsAdjacent(hold, '21P', '14P')).toBe(true);
  });

  it('does not treat positions that merely look close as adjacent', () => {
    expect(arePositionsAdjacent(hold, '12P', '21P')).toBe(false);
    expect(arePositionsAdjacent(hold, '11P', '13P')).toBe(false);
    expect(arePositionsAdjacent(hold, '11P', '24P')).toBe(false);
  });
});

describe('edge cases', () => {
  it('is never adjacent to itself', () => {
    expect(arePositionsAdjacent(b777.sections.mainDeck, '5L', '5L')).toBe(false);
    expect(arePositionsAdjacent(b777.sections.bulk, 'BULK', 'BULK')).toBe(false);
  });

  it('ignores positions that are not in the section', () => {
    expect(arePositionsAdjacent(b777.sections.forwardHold, '11P', '99P')).toBe(false);
    expect(arePositionsAdjacent(b777.sections.mainDeck, '5L', '99R')).toBe(false);
    expect(arePositionsAdjacent(undefined, '11P', '12P')).toBe(false);
  });

  it('never makes ULDs of different sections adjacent', () => {
    const fwd = { section: 'forwardHold', position: '14P' };
    const aft = { section: 'aftHold', position: '31P' };
    expect(areUldsAdjacent(b777, fwd, aft)).toBe(false);
  });
});

describe('every aircraft', () => {
  for (const [code, config] of Object.entries(AIRCRAFT_CONFIGS)) {
    it(`${code}: hold neighbours are exactly the consecutive positions`, () => {
      for (const key of ['forwardHold', 'aftHold']) {
        const section = config.sections[key];
        if (!section) continue;
        section.positions.forEach((a, i) => {
          section.positions.forEach((b, j) => {
            expect(arePositionsAdjacent(section, a, b), `${code} ${key} ${a}/${b}`).toBe(Math.abs(i - j) === 1);
          });
        });
      }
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

  it('flags neighbours across the 14P -> 21P jump', () => {
    expect(flagged([cold('C', 'forwardHold', '14P'), electronics('E', 'forwardHold', '21P')])).toBe(true);
  });

  it('no longer flags positions that only look close', () => {
    expect(flagged([cold('C', 'forwardHold', '12P'), electronics('E', 'forwardHold', '21P')])).toBe(false);
  });

  it('flags a diagonal neighbour on the main deck', () => {
    expect(flagged([cold('C', 'mainDeck', '5L'), electronics('E', 'mainDeck', '6R')])).toBe(true);
  });

  it('stays quiet when no aircraft layout is available', () => {
    const res = validateCargoLoad([cold('C', 'forwardHold', '11P'), electronics('E', 'forwardHold', '12P')]);
    expect(res.infos.some(i => i.ruleId === 'coldChainProximity')).toBe(false);
  });
});
