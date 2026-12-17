// Cargo generation logic - distributes payload into ULDs across aircraft sections

import { makeUldId, pickOwner } from './ULDOwners';
import { calculateZfwCg, cgLimits, cgSource, cgIsMeasured } from './CenterOfGravity';
import { getAircraftConfig, ULD_TYPES, uldVolume, convertWeight } from './AircraftData';
import { CARGO_CATEGORIES, getRandomDescription } from './CargoCategories';
import { FILL, PIECE_JITTER, requiredDensity, densityFit, sampleDensity } from './Density';
import { getRandomCompany, generateAWBNumber } from './CompanyData';
import { createRng, newSeed } from './Random';
import { sectionRows, positionRow } from './Adjacency';
import { resolveRoute, categoryWeight } from './RouteProfiles';
import { pickDgEntry, makeDgLine, buildNotocItems } from './DangerousGoods';
import { usesActiveUnit, bulkAllowed, activeUnitFor, COMMODITY_TEMPERATURE } from './Refrigeration';
import { airRange, fitsRange, mergeRange } from './Temperature';
import type { TempRange } from './Temperature';
import type { DgEntry } from './DangerousGoods';
import type { Rng } from './Random';

/** A load within this share of the target counts as having reached it. */
export const TARGET_TOLERANCE = 0.97;
/** how often a lower hold row that could take either is given a pallet rather than two containers */
const PALLET_ROW_CHANCE = 0.4;
const MAX_RETRIES = 4;
const RETRY_BOOST = 1.12;

export const generateCargoLoad = ({
  aircraftType,
  totalPayload,
  payloadUnit,
  cargoMode = 'mixed',
  primaryCategory = 'general_freight',
  categories = undefined,
  useRealWorldCompanies = false,
  scenario = null,
  origin = '',
  destination = '',
  seed = undefined,
  occupiedPositions = [],
  operator = ''
}: {
  aircraftType: string;
  totalPayload: number;
  payloadUnit: string;
  cargoMode?: string;
  primaryCategory?: string;
  /** the categories a mixed load draws from (a scenario's mix); all of them when missing or empty */
  categories?: string[];
  useRealWorldCompanies?: boolean;
  scenario?: { documentNotes?: string } | null;
  /** ICAO codes: they decide which categories and commodities are likely, or possible at all */
  origin?: string;
  destination?: string;
  /** same seed + same inputs => same manifest; a new one is made when omitted */
  seed?: string;
  /** positions that already hold a ULD (locked ones), as `section:position`: nothing is generated there */
  occupiedPositions?: string[];
  /** ICAO designator of the operating airline ("AZG"): most of the ULDs carry its owner code */
  operator?: string;
}) => {
  const config = getAircraftConfig(aircraftType);
  const manifestSeed = seed ?? newSeed();
  const rng = createRng(manifestSeed, 'cargo');
  const route = resolveRoute(origin, destination);
  
  // Convert payload to KG for internal calculations
  const payloadKg = payloadUnit === 'LBS' ? convertWeight(totalPayload, 'LBS', 'KG') : totalPayload;
  
  // Validate payload doesn't exceed aircraft max
  const effectivePayload = Math.min(payloadKg, config.maxPayload);
  
  const ulds = [];
  const usedIds = new Set<string>();
  const occupied = new Set(occupiedPositions);

  // A shipment is one air waybill: one commodity, one shipper, one consignee. A big one fills several ULDs.
  // Get available categories
  const known = (categories || []).filter(c => c in CARGO_CATEGORIES);
  const availableCategories = cargoMode === 'single' 
    ? [primaryCategory]
    : known.length > 0 ? known : Object.keys(CARGO_CATEGORIES);

  // Lay out every free position first: which ULD type goes where, and how much room that is.
  const sectionOrder = ['mainDeck', 'forwardHold', 'aftHold', 'bulk'];
  const slots: Slot[] = [];
  const free = (sectionKey: string, position: string) => !occupied.has(`${sectionKey}:${position}`);
  const randomTypes = (section) => section.uldTypes.filter((t: string) => !ULD_TYPES[t].active);
  for (const sectionKey of sectionOrder) {
    const section = config.sections[sectionKey];
    if (!section) continue;

    if (!section.rowLayout) {
      // shuffled, so shipments are not always side by side
      for (const position of rng.shuffle<string>(section.positions.filter((p: string) => free(sectionKey, p)))) {
        const uldType = rng.pick<string>(randomTypes(section));
        slots.push({ sectionKey, position, uldType, volume: uldVolume(uldType, section) });
      }
      continue;
    }

    // A lower hold row takes one pallet (11P) or two containers (11L and 11R), depending on what goes in it
    const palletTypes: string[] = randomTypes(section).filter((t: string) => ULD_TYPES[t].kind === 'pallet');
    const containerTypes: string[] = randomTypes(section).filter((t: string) => ULD_TYPES[t].kind === 'container');
    for (const row of rng.shuffle<string>(sectionRows(section))) {
      const taken = ['P', 'L', 'R'].filter(side => !free(sectionKey, `${row}${side}`)).length > 0;
      const sides = ['L', 'R'].filter(side => free(sectionKey, `${row}${side}`) && free(sectionKey, `${row}P`));
      const canPallet = palletTypes.length > 0 && !taken;
      const canPair = containerTypes.length > 0 && sides.length > 0;
      if (!canPallet && !canPair) continue;
      if (canPallet && (!canPair || rng.chance(PALLET_ROW_CHANCE))) {
        const uldType = rng.pick<string>(palletTypes);
        slots.push({ sectionKey, position: `${row}P`, uldType, volume: uldVolume(uldType, section) });
      } else {
        for (const side of sides) {
          const uldType = rng.pick<string>(containerTypes);
          slots.push({ sectionKey, position: `${row}${side}`, uldType, volume: uldVolume(uldType, section) });
        }
      }
    }
  }
  const capacityVolume = slots.reduce((sum, slot) => sum + slot.volume, 0);

  // The weight asked for decides what the load must average per m3, and so which commodities fit.
  // A single-commodity load has no say in it: it weighs what its commodity weighs.
  const required = cargoMode === 'single' ? 0 : requiredDensity(effectivePayload, capacityVolume);

  // Steps 1 and 2, as a draft that can be redone: a first try that falls short of a heavy target
  // is retried leaning harder on dense commodities (with its own seeded stream, so it stays
  // reproducible). The first draft is the plain one; retries only happen when it came up short.
  const draft = (boost: number, draftRng: Rng) => {
    const wanted = required * boost;
    const usedDescriptions: string[] = [];
    const usedShippers: string[] = [];
    const usedConsignees: string[] = [];
    let shipment: Shipment | null = null;

    // Each compartment has one temperature setting, so what the cargo in it needs from the air must
    // overlap. Cargo that carries its own cooling (active unit, dry ice, or needing less than the
    // +4 C the aircraft can give) does not count. See Temperature.ts.
    const sectionAir: Record<string, TempRange | null> = {};
    const airOf = (s: Shipment, sectionKey: string): TempRange | null => {
      if (s.onDryIce || (s.active && activeUnitFor(sectionKey))) return null;
      return airRange(COMMODITY_TEMPERATURE[s.description]?.range || CARGO_CATEGORIES[s.category]?.tempRange);
    };

    // One shipment: category and commodity picked for the route and the density needed, then its
    // company, waybill, packaging and refrigeration. The bulk hold only takes what may go there.
    const newShipment = (sectionKey: string): Shipment => {
      for (let attempt = 0; ; attempt++) {
        const category = attempt < 8
          ? draftRng.weighted<string>(availableCategories, c => categoryWeight(route, c) * densityFit(c, wanted))
          : 'general_freight';
        const description = getRandomDescription(category, usedDescriptions, draftRng, route);
        const dg = pickDgEntry(category, description, draftRng);
        const onDryIce = dg?.id === 'UN1845';
        const notifiable = !!dg && dg.notoc !== false;
        if (sectionKey === 'bulk' && !bulkAllowed(description, onDryIce, notifiable) && attempt < 12) continue;
        const active = usesActiveUnit(category, description, onDryIce, draftRng.next());
        const needs = onDryIce || (active && activeUnitFor(sectionKey))
          ? null
          : airRange(COMMODITY_TEMPERATURE[description]?.range || CARGO_CATEGORIES[category]?.tempRange);
        if (!fitsRange(needs, sectionAir[sectionKey] || null) && attempt < 12) continue;

        usedDescriptions.push(description);
        const shipper = getRandomCompany(category, 'shipper', usedShippers, { useRealWorld: useRealWorldCompanies, rng: draftRng, near: route.origin });
        const consignee = getRandomCompany(category, 'consignee', usedConsignees, { useRealWorld: useRealWorldCompanies, rng: draftRng, near: route.destination });
        usedShippers.push(shipper.name);
        usedConsignees.push(consignee.name);
        return {
          category,
          description,
          shipper,
          consignee,
          awb: generateAWBNumber(draftRng, operator),
          dg,
          onDryIce,
          notifiable,
          active,
          density: sampleDensity(category, draftRng),
          remaining: shipmentSize(category, draftRng)
        };
      }
    };

    // Step 1: fill every position with the volume the commodity would take, at its density.
    const candidates: Candidate[] = [];
    for (const original of slots) {
      let slot = original;

      // Start a new shipment when the last one has all its ULDs, or when this one cannot stay
      // where the next position is (a frozen shipment or dangerous goods cannot go in the bulk hold)
      if (shipment && shipment.remaining > 0 && slot.sectionKey === 'bulk' && !bulkAllowed(shipment.description, shipment.onDryIce, shipment.notifiable)) {
        shipment.remaining = 0;
      }
      // ... or when what it needs from the air does not match what the compartment already holds
      if (shipment && shipment.remaining > 0 && !fitsRange(airOf(shipment, slot.sectionKey), sectionAir[slot.sectionKey] || null)) {
        shipment.remaining = 0;
      }
      if (!shipment || shipment.remaining <= 0) {
        shipment = newShipment(slot.sectionKey);
      }
      shipment.remaining--;
      const needsAir = airOf(shipment, slot.sectionKey);
      if (needsAir) sectionAir[slot.sectionKey] = mergeRange(needsAir, sectionAir[slot.sectionKey] || null);

      // frozen and active-cooled goods get a refrigerated unit of their own
      const active = shipment.active ? activeUnitFor(slot.sectionKey) : null;
      if (active) {
        // a refrigerated container is half width: a lower hold row meant for a pallet takes it on its left side
        const position = ULD_TYPES[active].kind === 'container' && slot.position.endsWith('P') && config.sections[slot.sectionKey].rowLayout
          ? `${positionRow(slot.position)}L`
          : slot.position;
        slot = { ...slot, position, uldType: active, volume: ULD_TYPES[active].volume };
      }
      const uldSpec = ULD_TYPES[slot.uldType];
      const section = config.sections[slot.sectionKey];

      // weight = volume x fill x density, and never more than the ULD (or the hold) can take
      const density = shipment.density * (1 + (draftRng.next() * 2 - 1) * PIECE_JITTER);
      const fill = FILL.min + draftRng.next() * (FILL.max - FILL.min);
      const maxCargo = Math.min(uldSpec.maxGross - uldSpec.tare, section.maxWeight);
      candidates.push({ slot, shipment, density, weight: Math.min(slot.volume * fill * density, maxCargo) });
    }

    // Step 2: the weight target. When the positions hold more than that, some go unfilled or part
    // filled, picked at random; when they hold less, the load is volume limited and falls short.
    const accepted = new Map<Candidate, number>();
    const sectionTotals: Record<string, number> = {};
    let total = 0;
    for (const candidate of draftRng.shuffle<Candidate>(candidates)) {
      const { sectionKey } = candidate.slot;
      const room = Math.min(effectivePayload - total, config.sections[sectionKey].maxWeight - (sectionTotals[sectionKey] || 0));
      const weight = Math.floor(Math.min(candidate.weight, room));
      if (weight < 100 || weight < candidate.weight * 0.25) continue; // not worth a ULD
      accepted.set(candidate, weight);
      sectionTotals[sectionKey] = (sectionTotals[sectionKey] || 0) + weight;
      total += weight;
    }
    return { candidates, accepted, sectionTotals, total, rng: draftRng };
  };

  let chosen = draft(1, rng);
  for (let retry = 1; retry <= MAX_RETRIES && cargoMode !== 'single' && chosen.total < effectivePayload * TARGET_TOLERANCE; retry++) {
    const next = draft(Math.pow(RETRY_BOOST, retry), createRng(manifestSeed, `cargo-retry-${retry}`));
    if (next.total > chosen.total) chosen = next;
  }
  const { candidates, accepted, sectionTotals } = chosen;
  const rest = chosen.rng;

  // Step 3: the ULDs, in position order. Dangerous goods are sized from the final weight.
  const sectionWeights = {};
  for (const candidate of candidates) {
    const actualWeight = accepted.get(candidate);
    if (actualWeight === undefined) continue;
    const { slot, shipment: ship, density } = candidate;
    const { category, description, shipper, consignee } = ship;
    const { sectionKey, position, uldType } = slot;
    const uldSpec = ULD_TYPES[uldType];
    const section = config.sections[sectionKey];
    const catData = CARGO_CATEGORIES[category];

    const dgItems = ship.dg ? [makeDgLine(ship.dg, category, actualWeight, rest, sectionKey === 'mainDeck')] : [];
    const hazmat = dgItems.some(line => line.notoc);

    const uld = {
      uld_id: makeUldId(uldType, pickOwner(operator, rest), rest, usedIds),
      uld_type: uldType,
      uld_type_name: uldSpec.name,
      position: position,
      section: sectionKey,
      section_name: section.name,
      weight: Math.round(actualWeight),
      gross_weight: Math.round(actualWeight + uldSpec.tare),
      tare_weight: uldSpec.tare,
      volume: slot.volume,
      volume_used: Math.round((actualWeight / density) * 10) / 10,
      density: Math.round(density),
      cargo_description: description,
      category: category,
      category_name: catData.name,
      category_code: catData.code,
      shipper: shipper,
      consignee: consignee,
      awb_number: ship.awb,
      shipment_part: 1,
      shipment_parts: 1,
      shipment_weight: Math.round(actualWeight),
      temp_controlled: catData.tempControlled,
      temp_requirement: COMMODITY_TEMPERATURE[description]?.range || catData.tempRange || null,
      temp_advisory: COMMODITY_TEMPERATURE[description]?.advisory || catData.tempAdvisory || null,
      active_cooling: ship.active && uldSpec.active === true,
      dg_items: dgItems,
      hazmat,
      notoc_required: hazmat || category === 'live_animals' || !!catData.tempControlled,
      lithium_battery: dgItems.some(line => line.lithium)
    };
    ulds.push(uld);
  }

  for (const sectionKey of sectionOrder) {
    const section = config.sections[sectionKey];
    if (!section) continue;
    const weight = sectionTotals[sectionKey] || 0;
    sectionWeights[sectionKey] = {
      name: section.name,
      weight: Math.round(weight),
      maxWeight: section.maxWeight,
      utilization: Math.round((weight / section.maxWeight) * 100)
    };
  }
  
  // Now that it is known how many ULDs each shipment really got, say so on every part
  const parts: Record<string, typeof ulds> = {};
  for (const uld of ulds) (parts[uld.awb_number] ||= []).push(uld);
  for (const group of Object.values(parts)) {
    const weight = group.reduce((sum, u) => sum + u.weight, 0);
    group.forEach((u, i) => {
      u.shipment_part = i + 1;
      u.shipment_parts = group.length;
      u.shipment_weight = weight;
    });
  }

  // Calculate totals and CG
  const totalWeight = ulds.reduce((sum, u) => sum + u.weight, 0);
  const cgPosition = calculateZfwCg(ulds, config);
  
  // Generate dispatcher remarks
  const remarks = generateDispatcherRemarks(ulds, config, payloadUnit);
  
  // Identify special cargo
  const specialCargo = ulds.filter(u => u.temp_controlled || u.hazmat || u.notoc_required || u.lithium_battery);
  const notocRequired = ulds.some(u => u.notoc_required || u.hazmat);
  const notocItems = buildNotocItems(ulds);

  // Volume against weight: which one the load ran out of
  const volumeUsed = ulds.reduce((sum, u) => sum + u.volume_used, 0);
  const targetReached = totalWeight >= effectivePayload * TARGET_TOLERANCE;
  
  return {
    seed: manifestSeed,
    routeProfile: route.summary,
    ulds,
    sectionWeights,
    totalWeight: Math.round(totalWeight),
    totalWeightUnit: payloadUnit,
    totalWeightDisplay: payloadUnit === 'LBS' 
      ? Math.round(convertWeight(totalWeight, 'KG', 'LBS'))
      : Math.round(totalWeight),
    cgPosition: Math.round(cgPosition * 10) / 10,
    cgSource: cgSource(config),
    cgMeasured: cgIsMeasured(config),
    cgRange: cgLimits(ulds, config),
    cgTarget: config.cgTarget,
    payloadUtilization: Math.round((totalWeight / config.maxPayload) * 100),
    targetWeight: Math.round(effectivePayload),
    /** false when the positions were full before the target weight: a volume limited ("cubed out") load */
    targetReached,
    volumeCapacity: Math.round(capacityVolume * 10) / 10,
    volumeUsed: Math.round(volumeUsed * 10) / 10,
    volumeUtilization: capacityVolume > 0 ? Math.round((volumeUsed / capacityVolume) * 100) : 0,
    averageDensity: volumeUsed > 0 ? Math.round(totalWeight / volumeUsed) : 0,
    aircraftMaxPayload: config.maxPayload,
    remarks,
    specialCargo,
    notocRequired,
    notocItems,
    scenarioNote: scenario?.documentNotes || null
  };
};

interface Shipment {
  category: string;
  description: string;
  shipper: { name: string; city: string; country: string; type: string };
  consignee: { name: string; city: string; country: string; type: string };
  awb: string;
  /** dangerous goods this shipment carries (the commodity itself, dry ice, or lithium batteries) */
  dg: DgEntry | null;
  /** travels on dry ice */
  onDryIce: boolean;
  /** carries dangerous goods that go on the NOTOC */
  notifiable: boolean;
  /** travels in an active refrigerated unit (RAP on the main deck, RKN in a hold) */
  active: boolean;
  /** kg per m3 this commodity packs to */
  density: number;
  /** ULDs still to be filled with this shipment */
  remaining: number;
}

interface Slot {
  sectionKey: string;
  position: string;
  uldType: string;
  /** usable m3 */
  volume: number;
}

interface Candidate {
  slot: Slot;
  shipment: Shipment;
  density: number;
  /** what the volume would weigh, before the weight target is applied */
  weight: number;
}

/** The most ULDs one shipment of this category tends to fill. Parcels and parts for a plant run big, medicine and DG small. */
export const MAX_SHIPMENT_ULDS: Record<string, number> = {
  ecommerce: 6, automotive: 5, industrial_machinery: 4, seafood: 4, textiles: 4,
  general_freight: 3, electronics: 3, pharmaceuticals: 2, dangerous_goods: 2, live_animals: 2
};

/** 1 to the category's maximum, leaning towards small shipments. */
const shipmentSize = (category: string, rng: Rng) =>
  1 + Math.floor(Math.pow(rng.next(), 1.6) * (MAX_SHIPMENT_ULDS[category] ?? 2));

const generateDispatcherRemarks = (ulds, config, unit) => {
  const remarks = [];
  
  const tempControlled = ulds.filter(u => u.temp_controlled);
  const bulkCold = tempControlled.filter(u => u.section === 'bulk');
  const hazmat = ulds.filter(u => u.hazmat);
  const lithium = ulds.filter(u => u.lithium_battery);
  
  if (tempControlled.length > 0) {
    remarks.push(`TEMP SENSITIVE: ${tempControlled.length} ULD(s) require temperature monitoring. Verify cold chain documentation.`);
  }
  
  if (bulkCold.length > 0) {
    const ranges = [...new Set(bulkCold.map(u => u.temp_requirement))].join(' / ');
    remarks.push(`BULK HOLD: temperature sensitive cargo (${ranges}) in ${bulkCold.map(u => u.uld_id).join(', ')}. Set the bulk hold heating for it; the compartment is heated, not cooled.`);
  }

  const reefers = ulds.filter(u => u.active_cooling);
  if (reefers.length > 0) {
    remarks.push(`ACTIVE COOLING: ${reefers.length} refrigerated unit(s) (${reefers.map(u => u.uld_type).filter((t, i, a) => a.indexOf(t) === i).join('/')}). Check power and set points before loading.`);
  }

  if (hazmat.length > 0) {
    const lines = hazmat.flatMap(u => (u.dg_items || []).filter(l => l.notoc));
    const cao = lines.filter(l => l.cao).length;
    remarks.push(`DGR: ${hazmat.length} ULD(s), ${lines.length} DG line(s)${cao > 0 ? `, ${cao} CAO` : ''}. NOTOC required. Verify DG documentation, labeling and segregation.`);
  }

  const dryIce = ulds.filter(u => (u.dg_items || []).some(l => l.un === 'UN1845'));
  if (dryIce.length > 0) {
    const kg = dryIce.reduce((sum, u) => sum + u.dg_items.filter(l => l.un === 'UN1845').reduce((s2, l) => s2 + l.totalNet, 0), 0);
    remarks.push(`DRY ICE (UN1845): ${dryIce.length} ULD(s), ${kg} kg in total. Ventilation required; keep away from live animals.`);
  }

  if (lithium.length > 0) {
    const sectionII = lithium.filter(u => !u.hazmat).length;
    remarks.push(`LITHIUM BATTERIES: ${lithium.length} ULD(s)${sectionII > 0 ? `, ${sectionII} under Section II (not on the NOTOC)` : ''}. Verify battery marking and state of charge.`);
  }
  
  const heavyUlds = ulds.filter(u => u.weight > 5000);
  if (heavyUlds.length > 0) {
    remarks.push(`HEAVY CARGO: ${heavyUlds.length} ULD(s) exceed 5000 KG. Verify tie-down and floor loading limits.`);
  }
  
  if (remarks.length === 0) {
    remarks.push('No special handling requirements. Standard cargo procedures apply.');
  }
  
  return remarks;
};

/** The serial comes from the seed, so the same manifest keeps the same number (the date is today's). */
export const generateManifestNumber = (seed?: string, date = new Date()) => {
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const serialValue = seed ? createRng(seed, 'manifest').int(10000) : Math.floor(Math.random() * 10000);
  const serial = serialValue.toString().padStart(4, '0');
  return `CGO-${dateStr}-${serial}`;
};