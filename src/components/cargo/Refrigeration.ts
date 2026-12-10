// What temperature a commodity travels at, and what keeps it there.
//
// A main deck or a lower hold is not a freezer, so frozen goods cannot ride in an ordinary pallet
// or container: they go in an active refrigerated unit (a RAP pallet, an RKN container) or are
// packed with dry ice, which is itself a dangerous good (UN1845). Cool-chain medicines (2-8 C)
// often use active units too, but plenty travel in passive packaging. The bulk hold is heated, so
// it suits cool but not frozen cargo.
//
// Data meant for review. Changing it changes what a seed generates (bump DATA_VERSION).

/** Commodities shipped frozen: -18 C or below. */
export const FROZEN_COMMODITIES = ['Frozen tuna loins', 'King crab legs - frozen', 'Frozen seafood mix'];

/** The temperature a commodity needs, where it is narrower than its category's range. */
export const COMMODITY_TEMPERATURE: Record<string, { range: string; advisory: string }> = {
  'Frozen tuna loins': { range: '-18°C or below', advisory: 'Frozen product: keep at -18°C or below. Active refrigerated unit or dry ice.' },
  'King crab legs - frozen': { range: '-18°C or below', advisory: 'Frozen product: keep at -18°C or below. Active refrigerated unit or dry ice.' },
  'Frozen seafood mix': { range: '-18°C or below', advisory: 'Frozen product: keep at -18°C or below. Active refrigerated unit or dry ice.' },
  'Fresh Atlantic salmon': { range: '0°C to +4°C', advisory: 'Fresh fish on ice: 0°C to +4°C. Time-sensitive cargo.' },
  'Fresh oysters - temperature critical': { range: '+2°C to +8°C', advisory: 'Live bivalves: +2°C to +8°C. Do not freeze. Time-sensitive cargo.' },
  'Live lobster shipment': { range: '+2°C to +8°C', advisory: 'Live crustaceans: +2°C to +8°C, kept damp. Time-sensitive cargo.' },
  'Live shellfish': { range: '+2°C to +8°C', advisory: 'Live shellfish: +2°C to +8°C. Do not freeze. Time-sensitive cargo.' },
  'Fresh prawns': { range: '0°C to +4°C', advisory: 'Fresh product on ice: 0°C to +4°C. Time-sensitive cargo.' },
  'Sashimi-grade fish': { range: '0°C to +2°C', advisory: 'Sashimi grade: 0°C to +2°C. Time-sensitive cargo.' },
  'Fresh fish fillets': { range: '0°C to +4°C', advisory: 'Fresh fish on ice: 0°C to +4°C. Time-sensitive cargo.' }
};

/** Share of the other temperature-controlled shipments that use an active unit (the rest are passive). */
export const ACTIVE_UNIT_CHANCE: Record<string, number> = { pharmaceuticals: 0.5 };

export const isFrozen = (description: string) => FROZEN_COMMODITIES.includes(description);

/**
 * Does this shipment travel in an active refrigerated unit? Frozen goods always do, unless they
 * ride on dry ice; `roll` is a random number in [0, 1) for the ones that sometimes do.
 */
export const usesActiveUnit = (category: string, description: string, onDryIce: boolean, roll: number): boolean => {
  if (onDryIce) return false;
  if (isFrozen(description)) return true;
  return roll < (ACTIVE_UNIT_CHANCE[category] ?? 0);
};

/** Can this shipment go in the bulk hold? Not if it needs a unit of its own or is notifiable DG. */
export const bulkAllowed = (description: string, onDryIce: boolean, notifiableDg: boolean): boolean =>
  !notifiableDg && (onDryIce || !isFrozen(description));

/** The refrigerated unit type for a compartment, or null where there is none (the bulk hold). */
export const activeUnitFor = (sectionKey: string): string | null =>
  sectionKey === 'mainDeck' ? 'RAP' : sectionKey === 'bulk' ? null : 'RKN';
