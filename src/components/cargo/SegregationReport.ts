// The segregation check, written out pair by pair. A NOTOC that only says "segregation checked"
// does not let anyone see what was checked: this lists every pair of dangerous goods whose
// hazard labels must be kept apart, where each one sits, and the verdict.
//
// The rule applied here (see SEGREGATION_NOTE for how far the label table can be trusted):
// two such packages must not share a ULD and must not sit in adjacent positions. Different
// compartments are always apart.

import { uldDistance } from './Adjacency';
import { segregationConflict, labelsOf } from './DangerousGoods';
import type { DgLine } from './DangerousGoods';

interface UldLike {
  uld_id: string;
  section?: string;
  position?: string;
  dg_items?: DgLine[];
}

export interface SegregationRow {
  a: string;
  b: string;
  posA: string;
  posB: string;
  /** the labels involved, e.g. "5.1 / 3" */
  labels: string;
  /** how the two are placed: "same ULD", "adjacent", "2 positions apart", "different compartments" */
  placement: string;
  ok: boolean;
}

export interface SegregationReport {
  rows: SegregationRow[];
  /** pairs of notifiable DG ULDs (and of lines in one ULD) with no segregation requirement between their labels */
  unrestricted: number;
  conflicts: number;
}

const SECTION_LABEL: Record<string, string> = { mainDeck: 'MAIN', forwardHold: 'FWD', aftHold: 'AFT', bulk: 'BULK' };
const where = (uld: UldLike) => `${uld.position || '?'} ${SECTION_LABEL[uld.section || ''] || ''}`.trim();

const placementOf = (config, a: UldLike, b: UldLike): { text: string; ok: boolean } => {
  if (a.uld_id === b.uld_id) return { text: 'same ULD', ok: false };
  const distance = uldDistance(config, a, b);
  if (distance === null) return { text: 'different compartments', ok: true };
  if (distance === 0) return { text: 'same row', ok: false };
  if (distance === 1) return { text: 'adjacent rows', ok: false };
  return { text: `${distance} rows apart`, ok: true };
};

export const buildSegregationReport = (ulds: UldLike[], config): SegregationReport => {
  const withDg = ulds
    .map(uld => ({ uld, lines: (uld.dg_items || []).filter(l => l.notoc) }))
    .filter(x => x.lines.length > 0);

  const rows: SegregationRow[] = [];
  let unrestricted = 0;

  const check = (a: UldLike, la: DgLine, b: UldLike, lb: DgLine) => {
    if (!segregationConflict(la, lb)) { unrestricted++; return; }
    const placement = placementOf(config, a, b);
    rows.push({
      a: a.uld_id, b: b.uld_id, posA: where(a), posB: where(b),
      labels: `${labelsOf(la).join('+')} / ${labelsOf(lb).join('+')}`,
      placement: placement.text, ok: placement.ok
    });
  };

  for (let i = 0; i < withDg.length; i++) {
    const own = withDg[i];
    for (let x = 0; x < own.lines.length; x++) {
      for (let y = x + 1; y < own.lines.length; y++) check(own.uld, own.lines[x], own.uld, own.lines[y]);
    }
    for (let j = i + 1; j < withDg.length; j++) {
      for (const la of own.lines) for (const lb of withDg[j].lines) check(own.uld, la, withDg[j].uld, lb);
    }
  }

  return { rows, unrestricted, conflicts: rows.filter(r => !r.ok).length };
};
