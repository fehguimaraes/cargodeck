// IATA special handling codes (SHC) for a ULD, from what it carries.
//
// RELIABILITY: written from memory of the IATA codes, like the dangerous goods table: check them
// against the current Cargo Services Conference Resolutions manual before relying on them.
// Section II lithium batteries get the "E" codes (not fully regulated), fully regulated ones the
// "R" codes.

import type { DgLine } from './DangerousGoods';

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
