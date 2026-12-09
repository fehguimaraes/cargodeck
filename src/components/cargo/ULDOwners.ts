// Who owns the ULDs on a flight.
//
// The last two characters of a ULD identification number are the owner code, assigned by IATA
// (Resolution 686); for an airline's own units it is the airline's two-character IATA designator
// ("AKE12345AA": a container owned by American Airlines). The owner is not necessarily the operator:
// ULDs travel with the cargo they were built for and are pooled, leased and interlined. On a cargo
// airline's flight most of the units are still its own.
//
// RELIABILITY: the ICAO to IATA table is from memory, and the share of own units is a plausible
// figure, not measured data. Check both before treating them as facts. Changing either changes
// what a seed generates: bump DATA_VERSION.

import type { Rng } from './Random';

/** Share of the units on a flight that carry the operator's own owner code. */
export const OWN_SHARE = 0.8;

/** ICAO airline designator to IATA designator, for cargo airlines and the big combination carriers. */
export const ICAO_TO_IATA: Record<string, string> = {
  FDX: 'FX', UPS: '5X', GTI: '5Y', CLX: 'CV', BOX: '3S', DHK: 'D0', BCS: 'QY', PAC: 'PO', CKS: 'K4',
  ABW: 'RU', AZG: 'ZP', MAS: 'MH', CKK: 'CK', CAO: 'CA', CPA: 'CX', SQC: 'SQ', QTR: 'QR', UAE: 'EK',
  ETH: 'ET', KAL: 'KE', DLH: 'LH', KLM: 'KL', AFR: 'AF', THY: 'TK', LCO: 'UC', NCA: 'KZ', ANA: 'NH',
  JAL: 'JL', EVA: 'BR', CAL: 'CI', ETD: 'EY', QFA: 'QF', AAL: 'AA', UAL: 'UA', DAL: 'DL', BAW: 'BA', ACA: 'AC'
};

/** Owners other than the operator that are plausible on a cargo flight: partners, big carriers, lessors' usual customers. */
const OTHER_OWNERS = ['FX', '5X', '5Y', 'CV', '3S', 'QR', 'EK', 'LH', 'KL', 'AF', 'TK', 'SQ', 'CX', 'KE', 'EY', 'QY', 'D0', 'PO'];

/** The three-letter airline designator a flight number starts with ("AZG323" gives "AZG"), or "". */
export const operatorOf = (flightData: { airline?: string; flight_number?: string } | null | undefined): string => {
  const given = String(flightData?.airline || '').trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(given)) return given;
  const match = /^([A-Z]{3})\d/.exec(String(flightData?.flight_number || '').trim().toUpperCase());
  return match ? match[1] : '';
};

/** The operator's own owner code, or null when its designator is not in the table. */
export const ownOwnerCode = (operator: string): string | null => ICAO_TO_IATA[String(operator || '').toUpperCase()] || null;

/** Picks the owner code for one ULD: the operator's own most of the time, someone else's otherwise. */
export const pickOwner = (operator: string, rng: Rng): string => {
  const own = ownOwnerCode(operator);
  const others = OTHER_OWNERS.filter(code => code !== own);
  if (!own) return rng.pick(others);
  return rng.chance(OWN_SHARE) ? own : rng.pick(others);
};

/**
 * "PMC48213AA": type, a five-digit serial and the owner code. Serials are unique within a load.
 * Bulk loads are not ULDs: the single bulk load is just "BULK", and documents print "-" for it.
 */
export const makeUldId = (type: string, owner: string, rng: Rng, used: Set<string>): string => {
  if (type === 'BULK') return 'BULK';
  for (;;) {
    // four or five digits, as real serials are
    const serial = String(1000 + rng.int(99000));
    const id = `${type}${serial}${owner}`;
    if (!used.has(id)) { used.add(id); return id; }
  }
};
