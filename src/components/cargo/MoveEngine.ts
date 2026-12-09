import { cgLimits } from './CenterOfGravity';
// Pure helpers for moving ULDs between positions/sections.
// No React in here: everything takes data in and returns data out, so it can be tested directly.

import { getAircraftConfig, ULD_TYPES } from './AircraftData';
import { positionRow } from './Adjacency';
import { validateCargoLoad, recalculateCG, recalculateSectionWeights } from './ValidationEngine';

export interface Uld {
  uld_id: string;
  uld_type: string;
  section: string;
  section_name: string;
  position: string;
  weight: number;
  tare_weight?: number;
  flags?: string[];
  [key: string]: unknown;
}

export interface MovePlan {
  ok: boolean;
  error?: string;
  /** ULDs to write back: the edited one, plus the swapped partner if any */
  updates?: Uld[];
  swapped?: Uld | null;
  nextUlds?: Uld[];
  before?: ReturnType<typeof evaluateLoad>;
  after?: ReturnType<typeof evaluateLoad>;
  diff?: ReturnType<typeof diffValidation>;
}

export const grossWeightOf = (uld: Uld) => (uld.weight || 0) + (uld.tare_weight || 0);

/**
 * Can this ULD physically go into this section?
 * Checks the section's accepted ULD types and its per-ULD gross weight limit.
 */
export const checkFit = (uld, sectionKey, config) => {
  const section = config?.sections?.[sectionKey];
  if (!section) return { ok: false, reason: 'Unknown section' };

  if (!section.uldTypes.includes(uld.uld_type)) {
    return { ok: false, reason: `${uld.uld_type} is not accepted in ${section.name}` };
  }

  const gross = grossWeightOf(uld);
  const ownLimit = ULD_TYPES[uld.uld_type]?.maxGross;
  if (ownLimit && gross > ownLimit && uld.section !== sectionKey) {
    return { ok: false, reason: `Gross ${gross} kg exceeds the ${ownLimit} kg limit of a ${uld.uld_type}` };
  }
  if (gross > section.maxUldWeight) {
    return {
      ok: false,
      reason: `Gross ${gross} kg exceeds the ${section.maxUldWeight} kg per-ULD limit of ${section.name}`
    };
  }

  return { ok: true };
};

/**
 * Like checkFit, but a ULD that stays in its own section is never re-judged: the generator can
 * produce ULDs above the section's per-ULD limit, and that must not block editing them in place.
 */
export const checkMove = (uld, fromSection, toSection, config) =>
  fromSection === toSection ? { ok: true } : checkFit(uld, toSection, config);

/**
 * Can this ULD sit in this position of a lower hold? A row takes one pallet ("11P") or two
 * containers ("11L", "11R"): a pallet only fits a P position and a container only an L or R one,
 * and a row with a pallet in it has no room for containers (and the other way round).
 * Sections that are not made of such rows accept any position.
 */
export const checkPosition = (uld, sectionKey, position, ulds, config) => {
  const section = config?.sections?.[sectionKey];
  if (!section?.rowLayout) return { ok: true };

  const spec = ULD_TYPES[uld.uld_type];
  const isPalletPosition = position.endsWith('P');
  if (isPalletPosition && spec?.kind !== 'pallet') {
    return { ok: false, reason: `${position} is a pallet position: ${uld.uld_type} is a container` };
  }
  if (!isPalletPosition && spec?.kind === 'pallet') {
    return { ok: false, reason: `${position} is a half-width container position: ${uld.uld_type} is a pallet` };
  }

  const row = positionRow(position);
  const others = ulds.filter(u =>
    u.uld_id !== uld.uld_id && u.section === sectionKey && positionRow(u.position) === row && u.position !== position
  );
  const clash = others.find(u => u.position.endsWith('P') !== isPalletPosition);
  if (clash) {
    return {
      ok: false,
      reason: isPalletPosition
        ? `Row ${row} already holds a container (${clash.uld_id}): a pallet needs the whole row`
        : `Row ${row} holds a pallet (${clash.uld_id}): no room for a container`
    };
  }
  return { ok: true };
};

/** Who is sitting in this slot, ignoring `excludeId` (the ULD being moved)? */
export const findOccupant = (ulds, sectionKey, position, excludeId) =>
  ulds.find(u => u.uld_id !== excludeId && u.section === sectionKey && u.position === position) || null;

/**
 * Every position of a section, with who occupies it and whether the move is possible.
 * `moving` is the ULD as it currently sits in `ulds` (its original slot matters for swaps).
 */
export const getSlotOptions = (moving, sectionKey, ulds, config) => {
  const section = config?.sections?.[sectionKey];
  if (!section) return [];

  const fit = checkMove(moving, moving.section, sectionKey, config);

  // a pallet is never offered an L/R position, nor a container a P one
  const kindFits = (position: string) => {
    if (!section.rowLayout) return true;
    const isPalletPosition = position.endsWith('P');
    return isPalletPosition === (ULD_TYPES[moving.uld_type]?.kind === 'pallet');
  };

  return section.positions.filter(kindFits).map(position => {
    const isCurrent = moving.section === sectionKey && moving.position === position;
    const occupant = isCurrent ? null : findOccupant(ulds, sectionKey, position, moving.uld_id);

    if (!fit.ok) {
      return { position, occupant, isCurrent, available: false, reason: fit.reason };
    }

    const place = isCurrent ? { ok: true } : checkPosition(moving, sectionKey, position, ulds, config);
    if (!place.ok) {
      return { position, occupant, isCurrent, available: false, reason: place.reason };
    }

    if (occupant) {
      // A swap sends the occupant to the slot we are leaving, so it has to fit there.
      const swapFit = checkMove(occupant, occupant.section, moving.section, config);
      const swapPlace = swapFit.ok ? checkPosition(occupant, moving.section, moving.position, ulds, config) : swapFit;
      if (!swapPlace.ok) {
        return {
          position,
          occupant,
          isCurrent,
          available: false,
          reason: `Cannot swap with ${occupant.uld_id}: ${swapPlace.reason}`
        };
      }
    }

    return { position, occupant, isCurrent, available: true };
  });
};

/** Sections this ULD could be moved to, each with a reason when it can't. */
export const getSectionOptions = (moving, config) =>
  Object.keys(config?.sections || {}).map((key) => {
    const section = config.sections[key];
    const fit = checkMove(moving, moving.section, key, config);
    return { key, name: section.name, available: fit.ok, reason: fit.reason };
  });

/** First free position of a section, or the first one if it is full (which means a swap). */
export const pickDefaultPosition = (moving, sectionKey, ulds, config) => {
  const options = getSlotOptions(moving, sectionKey, ulds, config);
  const current = options.find(o => o.isCurrent);
  if (current) return current.position;
  const free = options.find(o => o.available && !o.occupant);
  if (free) return free.position;
  const swappable = options.find(o => o.available);
  return (swappable || options[0])?.position;
};

/** Recompute everything derived from the ULD list: CG, section weights, validation. */
export const evaluateLoad = (ulds, config, enabledRules = null) => {
  const totalWeight = ulds.reduce((sum, u) => sum + u.weight, 0);
  const cgPosition = Math.round(recalculateCG(ulds, config) * 10) / 10;
  const sectionWeights = recalculateSectionWeights(ulds, config);
  const validation = validateCargoLoad(ulds, {
    cgPosition,
    cgRange: cgLimits(ulds, config),
    sectionWeights,
    aircraftConfig: config
  }, enabledRules);

  return {
    totalWeight,
    cgPosition,
    sectionWeights,
    cgRange: cgLimits(ulds, config),
    payloadUtilization: Math.round((totalWeight / config.maxPayload) * 100),
    validation
  };
};

const allIssues = (validation) => [...validation.warnings, ...validation.errors, ...validation.infos];

/** Compare two validation results by rule: what a change fixes, what it breaks, what is unchanged. */
export const diffValidation = (before, after) => {
  const beforeIssues = allIssues(before);
  const afterIssues = allIssues(after);
  const beforeIds = new Set(beforeIssues.map(i => i.ruleId));
  const afterIds = new Set(afterIssues.map(i => i.ruleId));

  return {
    resolved: beforeIssues.filter(i => !afterIds.has(i.ruleId)),
    introduced: afterIssues.filter(i => !beforeIds.has(i.ruleId)),
    remaining: afterIssues.filter(i => beforeIds.has(i.ruleId))
  };
};

/**
 * Simulate applying `edited` (a modified copy of an existing ULD) to the load.
 * If the target slot is taken, the occupant is swapped into the slot being vacated.
 *
 * Returns { ok: false, error } when the move is impossible, otherwise the updated ULDs,
 * the resulting load and a before/after diff of the validation rules.
 */
export const planMove = (
  ulds: Uld[],
  edited: Uld,
  aircraftType: string,
  enabledRules: Record<string, boolean> | null = null
): MovePlan => {
  const config = getAircraftConfig(aircraftType);
  const original = ulds.find(u => u.uld_id === edited.uld_id);
  if (!config || !original) return { ok: false, error: 'ULD not found' };

  const fit = checkMove(edited, original.section, edited.section, config);
  if (!fit.ok) return { ok: false, error: fit.reason };

  if (!config.sections[edited.section].positions.includes(edited.position)) {
    return { ok: false, error: `Position ${edited.position} does not exist in ${config.sections[edited.section].name}` };
  }

  const slotChanged = original.section !== edited.section || original.position !== edited.position;
  if (slotChanged) {
    const place = checkPosition(edited, edited.section, edited.position, ulds, config);
    if (!place.ok) return { ok: false, error: place.reason };
  }
  const occupant = slotChanged ? findOccupant(ulds, edited.section, edited.position, edited.uld_id) : null;

  let swapped = null;
  if (occupant) {
    const swapFit = checkMove(occupant, occupant.section, original.section, config);
    const swapPlace = swapFit.ok ? checkPosition(occupant, original.section, original.position, ulds, config) : swapFit;
    if (!swapPlace.ok) {
      return { ok: false, error: `Cannot swap with ${occupant.uld_id}: ${swapPlace.reason}` };
    }
    swapped = {
      ...occupant,
      section: original.section,
      section_name: original.section_name,
      position: original.position
    };
  }

  const nextUlds = ulds.map(u => {
    if (u.uld_id === edited.uld_id) return edited;
    if (swapped && u.uld_id === swapped.uld_id) return swapped;
    return u;
  });

  const before = evaluateLoad(ulds, config, enabledRules);
  const after = evaluateLoad(nextUlds, config, enabledRules);

  return {
    ok: true,
    updates: swapped ? [edited, swapped] : [edited],
    swapped,
    nextUlds,
    before,
    after,
    diff: diffValidation(before.validation, after.validation)
  };
};
