// IATA special handling codes (SHC) for a ULD, from what it carries.
//
// RELIABILITY: written from memory of the IATA codes, like the dangerous goods table: check them
// against the current Cargo Services Conference Resolutions manual before relying on them.
// Section II lithium batteries get the "E" codes (not fully regulated), fully regulated ones the
// "R" codes.

import type { DgLine } from './DangerousGoods';
import { isFrozen } from './Refrigeration';

const CLASS_CODE: Record<string, string> = {
  '2.1': 'RFG', '3': 'RFL', '4.1': 'RFS', '5.1': 'ROX', '5.2': 'ROP', '6.1': 'RPB', '6.2': 'RIS', '7': 'RRY', '8': 'RCM', '9': 'RMD'
};

const lineCode = (line: DgLine): string => {
  if (line.un === 'UN1845') return 'ICE';
  if (line.lithium) {
    const metal = line.un === 'UN3090' || line.un === 'UN3091';
    const sectionII = line.notoc === false;
    return metal ? (sectionII ? 'ELM' : 'RLM') : (sectionII ? 'ELI' : 'RLI');
  }
  return CLASS_CODE[line.hazClass] || 'RMD';
};

const CATEGORY_CODE: Record<string, string[]> = {
  pharmaceuticals: ['PIL', 'COL'],
  seafood: ['PES'],
  live_animals: ['AVI'],
  ecommerce: ['ECM']
};

/** The codes for one ULD, most important first, no repeats. */
export const shcFor = (uld: {
  category?: string; cargo_description?: string; temp_requirement?: string | null;
  dg_items?: DgLine[]; active_cooling?: boolean;
}): string[] => {
  const codes: string[] = [...(CATEGORY_CODE[uld.category || ''] || [])];
  if (uld.category === 'seafood' && /frozen/i.test(`${uld.cargo_description} ${uld.temp_requirement}`)) codes.push('FRO');
  for (const line of uld.dg_items || []) {
    codes.push(lineCode(line));
    if (line.cao) codes.push('CAO');
  }
  return codes.filter((code, i) => codes.indexOf(code) === i);
};

const hasDryIce = (uld: { dg_items?: DgLine[] }) => (uld.dg_items || []).some(line => line.un === 'UN1845');

/**
 * The special handling codes the NOTOC prints for special load other than dangerous goods:
 * animals (AVI), chilled goods (COL) and frozen goods (FRO) with what keeps them cold, dry ice (ICE)
 * or an active unit (ACT). The temperature itself is never printed per item.
 */
export const impFor = (uld: {
  category?: string; cargo_description?: string; temp_controlled?: boolean; active_cooling?: boolean; dg_items?: DgLine[];
}): string[] => {
  if (uld.category === 'live_animals') return ['AVI'];
  if (!uld.temp_controlled) return [];
  const base = uld.category === 'seafood' ? 'PES' : uld.category === 'pharmaceuticals' ? 'PIL' : 'PER';
  const ice = hasDryIce(uld);
  if (isFrozen(uld.cargo_description || '')) return [base, 'FRO', ...(ice ? ['ICE'] : uld.active_cooling ? ['ACT'] : [])];
  return [base, 'COL', ...(ice ? ['ICE'] : uld.active_cooling ? ['ACT'] : [])];
};

/** The IMP code of one dangerous goods line on the NOTOC (the CAO label has its own column). */
export const dgImp = (line: DgLine): string => lineCode(line);

/** Packages of a unit of special load: an estimate from its weight, since the generator does not count them. */
const PIECE_KG: Record<string, number> = { seafood: 22, pharmaceuticals: 14, live_animals: 9 };
export const piecesOf = (uld: { weight?: number; category?: string; pieces?: number }): number =>
  uld.pieces ?? Math.max(1, Math.round((uld.weight || 0) / (PIECE_KG[uld.category || ''] || 20)));
