// Loadsheet editions. Once the loading plan is issued the Loadsheet is a document the ramp works
// from; if the weights or fuel then change, a new edition is issued (EDNO 2, 3...) saying what was revised.
// The load itself does not change with an edition.

export interface EditionState {
  edition: number;
  /** the weights and fuel the current edition was calculated with */
  basis: any;
  /** what the last revision changed: FUEL, LIMITS, OEW */
  revised: string[];
}

const keys = {
  FUEL: ['ramp', 'taxi', 'takeoff', 'landing'],
  LIMITS: ['max_zfw', 'max_tow', 'max_ldw'],
  OEW: ['oew', 'occupants']
};

/** Which groups of numbers differ between two plans. */
export const diffWeights = (a: any, b: any): string[] =>
  Object.entries(keys)
    .filter(([, list]) => list.some(k => Math.round(a?.[k] || 0) !== Math.round(b?.[k] || 0)))
    .map(([name]) => name);

/** EDNO 1 when the plan is issued. */
export const firstEdition = (plan: any): EditionState | null => (plan ? { edition: 1, basis: plan, revised: [] } : null);

/** The state after the plan's weights became `plan`: the same state when nothing changed, else the next edition. */
export const reviseEdition = (state: EditionState | null, plan: any): EditionState | null => {
  if (!state) return null;
  if (!plan) return state;
  const changed = diffWeights(state.basis, plan);
  return changed.length === 0 ? state : { edition: state.edition + 1, basis: plan, revised: changed };
};
