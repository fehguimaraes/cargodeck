// Cargo generation logic - distributes payload into ULDs across aircraft sections

import { getAircraftConfig, ULD_TYPES, convertWeight } from './AircraftData';
import { CARGO_CATEGORIES, getRandomDescription, getRandomWeight } from './CargoCategories';
import { getRandomCompany, generateAWBNumber } from './CompanyData';
import { createRng, newSeed } from './Random';
import { resolveRoute, categoryWeight } from './RouteProfiles';
import { pickDgEntry, makeDgLine, buildNotocItems } from './DangerousGoods';
import type { DgEntry } from './DangerousGoods';
import type { Rng } from './Random';

export const generateCargoLoad = ({
  aircraftType,
  totalPayload,
  payloadUnit,
  cargoMode = 'mixed',
  primaryCategory = 'general_freight',
  useRealWorldCompanies = false,
  scenario = null,
  origin = '',
  destination = '',
  seed = undefined
}: {
  aircraftType: string;
  totalPayload: number;
  payloadUnit: string;
  cargoMode?: string;
  primaryCategory?: string;
  useRealWorldCompanies?: boolean;
  scenario?: { documentNotes?: string } | null;
  /** ICAO codes: they decide which categories and commodities are likely, or possible at all */
  origin?: string;
  destination?: string;
  /** same seed + same inputs => same manifest; a new one is made when omitted */
  seed?: string;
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
  const usedDescriptions = [];
  const usedShippers = [];
  const usedConsignees = [];
  
  let remainingPayload = effectivePayload;
  let uldCounter = 1;

  // A shipment is one air waybill: one commodity, one shipper, one consignee. A big one fills several ULDs.
  let shipment: Shipment | null = null;
  
  // Get available categories
  const availableCategories = cargoMode === 'single' 
    ? [primaryCategory]
    : Object.keys(CARGO_CATEGORIES);
  
  // Distribute across sections with weighted priority (main deck first, then holds)
  const sectionOrder = ['mainDeck', 'forwardHold', 'aftHold', 'bulk'];
  const sectionTargets = {
    mainDeck: 0.65,
    forwardHold: 0.18,
    aftHold: 0.12,
    bulk: 0.05
  };
  
  const sectionWeights = {};
  
  for (const sectionKey of sectionOrder) {
    const section = config.sections[sectionKey];
    if (!section || remainingPayload <= 0) continue;
    
    const targetWeight = Math.min(
      effectivePayload * sectionTargets[sectionKey],
      section.maxWeight,
      remainingPayload
    );
    
    let sectionTotal = 0;
    // Shuffle positions for variety
    const positions = rng.shuffle(section.positions);
    
    for (const position of positions) {
      if (remainingPayload <= 0 || sectionTotal >= targetWeight) break;
      
      // Select ULD type for this position
      const uldType = rng.pick<string>(section.uldTypes);
      const uldSpec = ULD_TYPES[uldType];
      
      // Start a new shipment when the last one has all its ULDs
      if (!shipment || shipment.remaining <= 0) {
        const category = rng.weighted<string>(availableCategories, c => categoryWeight(route, c));
        const description = getRandomDescription(category, usedDescriptions, rng, route);
        usedDescriptions.push(description);
        const shipper = getRandomCompany(category, 'shipper', usedShippers, { useRealWorld: useRealWorldCompanies, rng, near: route.origin });
        const consignee = getRandomCompany(category, 'consignee', usedConsignees, { useRealWorld: useRealWorldCompanies, rng, near: route.destination });
        usedShippers.push(shipper.name);
        usedConsignees.push(consignee.name);
        shipment = {
          category,
          description,
          shipper,
          consignee,
          awb: generateAWBNumber(rng),
          dg: pickDgEntry(category, description, rng),
          remaining: shipmentSize(category, rng)
        };
      }

      const { category, description, shipper, consignee } = shipment;
      const catData = CARGO_CATEGORIES[category];

      // Calculate weight for this ULD
      const maxUldCargo = uldSpec.maxGross - uldSpec.tare;
      const targetUldWeight = getRandomWeight(category, maxUldCargo, rng);
      const actualWeight = Math.min(targetUldWeight, remainingPayload, section.maxWeight - sectionTotal);

      if (actualWeight < 100) continue; // Skip very small loads
      shipment.remaining--;

      const dgItems = shipment.dg ? [makeDgLine(shipment.dg, category, actualWeight, rng)] : [];
      const hazmat = dgItems.some(line => line.notoc);

      // Generate ULD ID
      const uldId = generateUldId(uldType, uldCounter++, rng);
      
      // Build ULD object
      const uld = {
        uld_id: uldId,
        uld_type: uldType,
        uld_type_name: uldSpec.name,
        position: position,
        section: sectionKey,
        section_name: section.name,
        weight: Math.round(actualWeight),
        gross_weight: Math.round(actualWeight + uldSpec.tare),
        tare_weight: uldSpec.tare,
        cargo_description: description,
        category: category,
        category_name: catData.name,
        category_code: catData.code,
        shipper: shipper,
        consignee: consignee,
        awb_number: shipment.awb,
        shipment_part: 1,
        shipment_parts: 1,
        shipment_weight: Math.round(actualWeight),
        temp_controlled: catData.tempControlled,
        temp_requirement: catData.tempRange || null,
        temp_advisory: catData.tempAdvisory || null,
        dg_items: dgItems,
        hazmat,
        notoc_required: hazmat || category === 'live_animals',
        lithium_battery: dgItems.some(line => line.lithium)
      };
      
      ulds.push(uld);
      sectionTotal += actualWeight;
      remainingPayload -= actualWeight;
    }
    
    sectionWeights[sectionKey] = {
      name: section.name,
      weight: Math.round(sectionTotal),
      maxWeight: section.maxWeight,
      utilization: Math.round((sectionTotal / section.maxWeight) * 100)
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
  const cgPosition = calculateCG(ulds, config);
  
  // Generate dispatcher remarks
  const remarks = generateDispatcherRemarks(ulds, config, payloadUnit);
  
  // Identify special cargo
  const specialCargo = ulds.filter(u => u.temp_controlled || u.hazmat || u.notoc_required || u.lithium_battery);
  const notocRequired = ulds.some(u => u.notoc_required || u.hazmat);
  const notocItems = buildNotocItems(ulds);
  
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
    cgRange: config.cgRange,
    cgTarget: config.cgTarget,
    payloadUtilization: Math.round((totalWeight / config.maxPayload) * 100),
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
  /** ULDs still to be filled with this shipment */
  remaining: number;
}

/** The most ULDs one shipment of this category tends to fill. Parcels and parts for a plant run big, medicine and DG small. */
export const MAX_SHIPMENT_ULDS: Record<string, number> = {
  ecommerce: 6, automotive: 5, industrial_machinery: 4, seafood: 4, textiles: 4,
  general_freight: 3, electronics: 3, pharmaceuticals: 2, dangerous_goods: 2, live_animals: 2
};

/** 1 to the category's maximum, leaning towards small shipments. */
const shipmentSize = (category: string, rng: Rng) =>
  1 + Math.floor(Math.pow(rng.next(), 1.6) * (MAX_SHIPMENT_ULDS[category] ?? 2));

const generateUldId = (type, counter, rng: Rng) => {
  const prefix = type === 'BULK' ? 'BLK' : type;
  const airline = rng.pick(['GTI', 'FDX', 'UPS', 'CLX', 'ABW', 'MAS']);
  const serial = counter.toString().padStart(4, '0');
  return `${prefix}${serial}${airline}`;
};

const calculateCG = (ulds, config) => {
  // Simplified CG calculation based on section weights
  const sectionCgArms = {
    mainDeck: 0.5,
    forwardHold: 0.3,
    aftHold: 0.7,
    bulk: 0.85
  };
  
  let totalMoment = 0;
  let totalWeight = 0;
  
  for (const uld of ulds) {
    const arm = sectionCgArms[uld.section] || 0.5;
    totalMoment += uld.weight * arm;
    totalWeight += uld.weight;
  }
  
  if (totalWeight === 0) return config.cgTarget;
  
  const cgPercent = (totalMoment / totalWeight);
  const cgRange = config.cgRange.aft - config.cgRange.forward;
  
  return config.cgRange.forward + (cgPercent * cgRange);
};

const generateDispatcherRemarks = (ulds, config, unit) => {
  const remarks = [];
  
  const tempControlled = ulds.filter(u => u.temp_controlled);
  const hazmat = ulds.filter(u => u.hazmat);
  const lithium = ulds.filter(u => u.lithium_battery);
  
  if (tempControlled.length > 0) {
    remarks.push(`TEMP SENSITIVE: ${tempControlled.length} ULD(s) require temperature monitoring. Verify cold chain documentation.`);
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