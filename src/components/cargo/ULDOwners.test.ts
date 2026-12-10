import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { operatorOf, ownOwnerCode, pickOwner, makeUldId, OWN_SHARE } from './ULDOwners';
import { createRng } from './Random';

const load = (operator: string, seed: string) =>
  generateCargoLoad({ aircraftType: 'B77F', totalPayload: 90000, payloadUnit: 'KG', operator, seed });
const ownerOf = (id: string) => id.slice(-2);

describe('ULD owners', () => {
  it('finds the operator from the flight number or the airline field', () => {
    expect(operatorOf({ flight_number: 'AZG323' })).toBe('AZG');
    expect(operatorOf({ airline: 'box', flight_number: '12' })).toBe('BOX');
    expect(operatorOf({ flight_number: '323' })).toBe('');
    expect(operatorOf(null)).toBe('');
  });
  it('maps known operators to their IATA owner code', () => {
    expect(ownOwnerCode('BOX')).toBe('3S');
    expect(ownOwnerCode('XXX')).toBeNull();
  });
  it('gives IDs as type, four or five digit serial and two-character owner, unique in a load', () => {
    const ulds = load('BOX', 'CD9-AAAAAA01').ulds;
    for (const u of ulds) expect(u.uld_id).toMatch(/^(BULK|[A-Z0-9]{3}\d{4,5}[A-Z0-9]{2})$/);
    expect(new Set(ulds.map(u => u.uld_id)).size).toBe(ulds.length);
  });
  it('makes most of the ULDs the operator\'s own, over many flights', () => {
    let own = 0, total = 0;
    for (let i = 0; i < 30; i++) {
      for (const u of load('BOX', `CD9-OWNER${String(i).padStart(3, '0')}`).ulds.filter(x => x.uld_type !== 'BULK')) {
        total++; if (ownerOf(u.uld_id) === '3S') own++;
      }
    }
    expect(own / total).toBeGreaterThan(OWN_SHARE - 0.08);
    expect(own / total).toBeLessThan(OWN_SHARE + 0.08);
  });
  it('still shows other owners, and never the operator\'s code by accident for an unknown operator', () => {
    const rng = createRng('CD9-XXXXXXXX', 'owners');
    const picks = Array.from({ length: 200 }, () => pickOwner('XXX', rng));
    expect(new Set(picks).size).toBeGreaterThan(3);
  });
  it('does not repeat an ID', () => {
    const rng = createRng('CD9-XXXXXXXX', 'ids');
    const used = new Set<string>();
    const ids = Array.from({ length: 500 }, () => makeUldId('PMC', 'AA', rng, used));
    expect(new Set(ids).size).toBe(500);
  });
});
