// Cargo categories with descriptions, temp requirements, and generation data

import { mathRng } from './Random';
import type { Rng } from './Random';
import type { RouteProfile } from './RouteProfiles';
import { isCommodityAllowed } from './CommodityRules';

export const CARGO_CATEGORIES = {
  general_freight: {
    name: "General Freight",
    code: "GEN",
    description: "Mixed general cargo and consolidated freight",
    tempControlled: false,
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "Consolidated freight - various goods",
      "Mixed commercial shipment",
      "General merchandise",
      "Retail goods assortment",
      "Consumer products",
      "Household goods",
      "Building materials",
      "Office supplies and equipment",
      "Hardware and tools",
      "Packaging materials"
    ],
    density: { min: 130, max: 220 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  pharmaceuticals: {
    name: "Pharmaceuticals",
    code: "PIL",
    description: "Temperature-controlled pharmaceutical products",
    tempControlled: true,
    tempRange: "+2°C to +8°C",
    tempAdvisory: "Maintain cold chain integrity. Do not expose to direct sunlight. Temperature excursion limits: max 30 minutes outside range.",
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "Temperature-sensitive vaccines",
      "Biopharmaceutical products",
      "Clinical trial materials",
      "Insulin shipment",
      "Blood plasma derivatives",
      "Oncology medications",
      "Immunotherapy products",
      "Diagnostic reagents",
      "Medical biologics",
      "Specialty pharmaceuticals"
    ],
    density: { min: 100, max: 180 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  seafood: {
    name: "Seafood & Perishables",
    code: "PER",
    description: "Fresh and frozen seafood, perishable goods",
    tempControlled: true,
    tempRange: "-18°C to +4°C",
    tempAdvisory: "Fresh seafood: 0°C to +4°C. Frozen product: -18°C or below. Handle with care - time-sensitive cargo.",
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "Fresh Atlantic salmon",
      "Live lobster shipment",
      "Frozen tuna loins",
      "Fresh oysters - temperature critical",
      "King crab legs - frozen",
      "Fresh prawns",
      "Sashimi-grade fish",
      "Live shellfish",
      "Fresh fish fillets",
      "Frozen seafood mix"
    ],
    density: { min: 280, max: 450 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  electronics: {
    name: "Electronics",
    code: "ELE",
    description: "Consumer and industrial electronics",
    tempControlled: false,
    hazmat: false,
    notocRequired: false,
    lithiumBattery: true,
    descriptions: [
      "Smartphones and tablets",
      "Computer components",
      "Server equipment",
      "Networking hardware",
      "Consumer electronics",
      "Display panels",
      "Semiconductor wafers",
      "Medical electronics",
      "Industrial sensors",
      "Communication equipment"
    ],
    density: { min: 120, max: 200 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  industrial_machinery: {
    name: "Industrial Machinery",
    code: "MCH",
    description: "Heavy industrial equipment and machinery parts",
    tempControlled: false,
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "CNC machine components",
      "Industrial pump assembly",
      "Turbine parts",
      "Hydraulic systems",
      "Manufacturing equipment",
      "Precision tooling",
      "Generator components",
      "Compressor units",
      "Industrial robotics",
      "Mining equipment parts"
    ],
    density: { min: 250, max: 450 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  automotive: {
    name: "Automotive Parts",
    code: "AUT",
    description: "Vehicle components and spare parts",
    tempControlled: false,
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "Engine components",
      "Transmission assemblies",
      "Body panels",
      "Electronic control units",
      "Suspension parts",
      "Brake system components",
      "Interior trim parts",
      "Lighting assemblies",
      "Exhaust systems",
      "Wheel assemblies"
    ],
    density: { min: 200, max: 350 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  textiles: {
    name: "Textiles & Garments",
    code: "TEX",
    description: "Clothing, fabrics, and textile products",
    tempControlled: false,
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "Ready-to-wear garments",
      "Fabric rolls",
      "Fashion apparel",
      "Sportswear collection",
      "Luxury textiles",
      "Technical fabrics",
      "Home textiles",
      "Leather goods",
      "Footwear shipment",
      "Accessories and bags"
    ],
    density: { min: 80, max: 150 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  dangerous_goods: {
    name: "Dangerous Goods",
    code: "DGR",
    description: "Hazardous materials - requires NOTOC",
    tempControlled: false,
    hazmat: true,
    notocRequired: true,
    dgClasses: ["Class 3 - Flammable Liquids", "Class 8 - Corrosives", "Class 9 - Miscellaneous"],
    descriptions: [
      "Lithium batteries (Section II)",
      "Industrial chemicals",
      "Paint and coatings",
      "Aerosol products",
      "Cleaning agents",
      "Adhesives and sealants",
      "Fuel additives",
      "Laboratory chemicals",
      "Cosmetic products (flammable)",
      "Batteries (wet)"
    ],
    density: { min: 150, max: 300 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  live_animals: {
    name: "Live Animals",
    code: "AVI",
    description: "Live animal transport - special handling",
    tempControlled: true,
    tempRange: "+15°C to +25°C",
    tempAdvisory: "Maintain adequate ventilation. Avoid temperature extremes. Handle with care - live cargo.",
    hazmat: false,
    notocRequired: true,
    descriptions: [
      "Breeding livestock",
      "Day-old chicks",
      "Tropical fish",
      "Racing horses",
      "Zoo animals",
      "Laboratory animals",
      "Exotic birds",
      "Domestic pets",
      "Aquarium specimens",
      "Breeding poultry"
    ],
    density: { min: 70, max: 160 } // kg per m3 of ULD volume as loaded, packing and voids included
  },
  ecommerce: {
    name: "E-Commerce",
    code: "ECM",
    description: "Express parcels and e-commerce shipments",
    tempControlled: false,
    hazmat: false,
    notocRequired: false,
    descriptions: [
      "Express parcels - consolidated",
      "Online retail orders",
      "Cross-border e-commerce",
      "Same-day delivery packages",
      "Marketplace shipments",
      "Direct-to-consumer goods",
      "Return merchandise",
      "Priority mail",
      "Small packet post",
      "Express documents"
    ],
    density: { min: 90, max: 150 } // kg per m3 of ULD volume as loaded, packing and voids included
  }
};

/** Descriptions of a category that make sense on this route (all of them when no route is given). */
export const allowedDescriptions = (category, route: RouteProfile | null = null): string[] => {
  const cat = CARGO_CATEGORIES[category];
  if (!cat) return [];
  return route ? cat.descriptions.filter(d => isCommodityAllowed(d, route)) : cat.descriptions;
};

export const getRandomDescription = (category, usedDescriptions: string[] = [], rng: Rng = mathRng, route: RouteProfile | null = null): string => {
  const cat = CARGO_CATEGORIES[category];
  if (!cat) return "General cargo";

  // Hard rules first: only what the route allows. Then prefer what has not been used yet.
  const allowed = allowedDescriptions(category, route);
  const pool = allowed.length > 0 ? allowed : cat.descriptions;
  const fresh = pool.filter(d => !usedDescriptions.includes(d));
  return rng.pick<string>(fresh.length > 0 ? fresh : pool);
};
