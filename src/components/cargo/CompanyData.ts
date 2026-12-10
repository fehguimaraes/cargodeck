// Fictional and real-world company data for shipper/consignee generation

import { mathRng } from './Random';
import type { Rng } from './Random';
import { canonicalCountry } from './RouteProfiles';
import { generateRegionalCompany, pickCity } from './RegionalCompanies';
import { realCompaniesFor } from './RealForwarders';
import type { Company } from './RegionalCompanies';
import type { Place } from './RouteProfiles';

export const FICTIONAL_COMPANIES = {
  general_freight: {
    shippers: [
      { name: "GlobalTrade Logistics", city: "Rotterdam", country: "Netherlands", type: "Freight Forwarder" },
      { name: "Pacific Rim Exports", city: "Hong Kong", country: "Hong Kong", type: "Export Consolidator" },
      { name: "Meridian Cargo Services", city: "Dubai", country: "UAE", type: "Logistics Provider" },
      { name: "Atlantic Freight Solutions", city: "Hamburg", country: "Germany", type: "Freight Forwarder" },
      { name: "Eastern Star Trading", city: "Singapore", country: "Singapore", type: "Trading Company" },
      { name: "Continental Dispatch", city: "Chicago", country: "USA", type: "Distribution Center" },
      { name: "Nordic Freight AB", city: "Stockholm", country: "Sweden", type: "Freight Forwarder" },
      { name: "Silk Road Cargo", city: "Shanghai", country: "China", type: "Export Agent" }
    ],
    consignees: [
      { name: "Metro Distribution Center", city: "Los Angeles", country: "USA", type: "Warehouse" },
      { name: "EuroHub Logistics", city: "Frankfurt", country: "Germany", type: "Distribution Hub" },
      { name: "Asia Pacific Traders", city: "Sydney", country: "Australia", type: "Importer" },
      { name: "Northern Logistics Ltd", city: "Toronto", country: "Canada", type: "3PL Provider" },
      { name: "Gulf States Import Co", city: "Riyadh", country: "Saudi Arabia", type: "Importer" },
      { name: "Central European Cargo", city: "Vienna", country: "Austria", type: "Freight Handler" }
    ]
  },
  pharmaceuticals: {
    shippers: [
      { name: "BioGenesis Pharma", city: "Basel", country: "Switzerland", type: "Manufacturer" },
      { name: "MediCore Laboratories", city: "Dublin", country: "Ireland", type: "Pharmaceutical Lab" },
      { name: "VitaScience GmbH", city: "Munich", country: "Germany", type: "Biotech Company" },
      { name: "PharmaLogix International", city: "New Jersey", country: "USA", type: "Pharma Distributor" },
      { name: "Nordic Biopharma AS", city: "Copenhagen", country: "Denmark", type: "Manufacturer" },
      { name: "Asiatic Medicines Ltd", city: "Mumbai", country: "India", type: "Generic Manufacturer" }
    ],
    consignees: [
      { name: "Regional Medical Supply", city: "Atlanta", country: "USA", type: "Medical Distributor" },
      { name: "HealthFirst Distribution", city: "London", country: "UK", type: "Healthcare Logistics" },
      { name: "Pacific Medical Imports", city: "Tokyo", country: "Japan", type: "Pharma Importer" },
      { name: "MedExpress Logistics", city: "São Paulo", country: "Brazil", type: "Medical Distributor" },
      { name: "AfriMed Supply Chain", city: "Nairobi", country: "Kenya", type: "Healthcare Provider" }
    ]
  },
  seafood: {
    shippers: [
      { name: "Nordic Seafood AS", city: "Bergen", country: "Norway", type: "Fish Processor" },
      { name: "Pacific Catch Industries", city: "Anchorage", country: "USA", type: "Seafood Exporter" },
      { name: "Oceanic Harvest Ltd", city: "Reykjavik", country: "Iceland", type: "Fishing Company" },
      { name: "Chilean Sea Exports", city: "Puerto Montt", country: "Chile", type: "Salmon Producer" },
      { name: "Maritime Fresh Co", city: "Halifax", country: "Canada", type: "Lobster Exporter" },
      { name: "Tasman Seafoods", city: "Hobart", country: "Australia", type: "Seafood Processor" }
    ],
    consignees: [
      { name: "FreshMart Distributors", city: "New York", country: "USA", type: "Food Distributor" },
      { name: "Tokyo Fish Market Supply", city: "Tokyo", country: "Japan", type: "Seafood Wholesaler" },
      { name: "European Seafood Traders", city: "Paris", country: "France", type: "Food Importer" },
      { name: "Asia Gourmet Imports", city: "Hong Kong", country: "Hong Kong", type: "Food Distributor" },
      { name: "Premium Foods UAE", city: "Dubai", country: "UAE", type: "Food Importer" }
    ]
  },
  electronics: {
    shippers: [
      { name: "TechCore Manufacturing", city: "Shenzhen", country: "China", type: "Electronics Manufacturer" },
      { name: "Silicon Valley Exports", city: "San Jose", country: "USA", type: "Tech Company" },
      { name: "Taiwan Semiconductor Ltd", city: "Taipei", country: "Taiwan", type: "Chip Manufacturer" },
      { name: "Korea Electronics Corp", city: "Seoul", country: "South Korea", type: "Electronics OEM" },
      { name: "JapanTech Industries", city: "Osaka", country: "Japan", type: "Electronics Manufacturer" },
      { name: "Penang Electronics Sdn", city: "Penang", country: "Malaysia", type: "Component Maker" }
    ],
    consignees: [
      { name: "European Tech Imports", city: "Amsterdam", country: "Netherlands", type: "Tech Distributor" },
      { name: "Digital Solutions Inc", city: "Miami", country: "USA", type: "Electronics Retailer" },
      { name: "TechZone Distribution", city: "Sydney", country: "Australia", type: "IT Distributor" },
      { name: "Middle East Electronics", city: "Dubai", country: "UAE", type: "Electronics Importer" },
      { name: "Nordic IT Supply", city: "Helsinki", country: "Finland", type: "Tech Distributor" }
    ]
  },
  industrial_machinery: {
    shippers: [
      { name: "Precision Engineering AG", city: "Stuttgart", country: "Germany", type: "Machine Builder" },
      { name: "Heavy Industries Corp", city: "Nagoya", country: "Japan", type: "Industrial Manufacturer" },
      { name: "American Machine Works", city: "Cleveland", country: "USA", type: "Equipment Maker" },
      { name: "Scandinavia Machinery AB", city: "Gothenburg", country: "Sweden", type: "Industrial Equipment" },
      { name: "China Industrial Exports", city: "Tianjin", country: "China", type: "Machinery Exporter" }
    ],
    consignees: [
      { name: "Gulf Industrial Supplies", city: "Abu Dhabi", country: "UAE", type: "Industrial Importer" },
      { name: "South American Mining Co", city: "Santiago", country: "Chile", type: "Mining Company" },
      { name: "African Industrial Ltd", city: "Johannesburg", country: "South Africa", type: "Equipment Dealer" },
      { name: "European Manufacturing Hub", city: "Milan", country: "Italy", type: "Manufacturing Plant" },
      { name: "Asian Factory Solutions", city: "Bangkok", country: "Thailand", type: "Industrial Supplier" }
    ]
  },
  automotive: {
    shippers: [
      { name: "AutoParts Global GmbH", city: "Wolfsburg", country: "Germany", type: "OEM Supplier" },
      { name: "Japan Auto Components", city: "Toyota City", country: "Japan", type: "Parts Manufacturer" },
      { name: "Detroit Parts Supply", city: "Detroit", country: "USA", type: "Auto Parts Maker" },
      { name: "Korea Motor Parts Co", city: "Ulsan", country: "South Korea", type: "OEM Supplier" },
      { name: "European Auto Systems", city: "Turin", country: "Italy", type: "Component Maker" }
    ],
    consignees: [
      { name: "Regional Auto Assembly", city: "Puebla", country: "Mexico", type: "Assembly Plant" },
      { name: "UK Automotive Ltd", city: "Birmingham", country: "UK", type: "Vehicle Manufacturer" },
      { name: "Southeast Asia Motors", city: "Jakarta", country: "Indonesia", type: "Auto Assembler" },
      { name: "Brazilian Auto Works", city: "São Paulo", country: "Brazil", type: "Vehicle Plant" },
      { name: "Indian Motors Pvt Ltd", city: "Chennai", country: "India", type: "Auto Manufacturer" }
    ]
  },
  textiles: {
    shippers: [
      { name: "Shanghai Textile Mills", city: "Shanghai", country: "China", type: "Textile Manufacturer" },
      { name: "Bangladesh Garments Ltd", city: "Dhaka", country: "Bangladesh", type: "Garment Factory" },
      { name: "Vietnam Fashion Export", city: "Ho Chi Minh City", country: "Vietnam", type: "Apparel Maker" },
      { name: "Turkish Textiles AŞ", city: "Istanbul", country: "Turkey", type: "Fabric Producer" },
      { name: "India Fabrics Pvt Ltd", city: "Mumbai", country: "India", type: "Textile Exporter" }
    ],
    consignees: [
      { name: "Fashion Forward Inc", city: "New York", country: "USA", type: "Fashion Retailer" },
      { name: "European Style House", city: "Paris", country: "France", type: "Fashion Brand" },
      { name: "Nordic Fashion Group", city: "Stockholm", country: "Sweden", type: "Clothing Chain" },
      { name: "Australian Apparel Co", city: "Melbourne", country: "Australia", type: "Retailer" },
      { name: "Middle East Fashion", city: "Dubai", country: "UAE", type: "Fashion Distributor" }
    ]
  },
  dangerous_goods: {
    shippers: [
      { name: "ChemLogistics GmbH", city: "Ludwigshafen", country: "Germany", type: "Chemical Company" },
      { name: "Industrial Chemicals Inc", city: "Houston", country: "USA", type: "Chemical Manufacturer" },
      { name: "Asia Chemical Exports", city: "Singapore", country: "Singapore", type: "Chemical Trader" },
      { name: "European Hazmat Services", city: "Rotterdam", country: "Netherlands", type: "DG Specialist" }
    ],
    consignees: [
      { name: "Regional Chemical Supply", city: "São Paulo", country: "Brazil", type: "Chemical Distributor" },
      { name: "Manufacturing Industries Ltd", city: "Mumbai", country: "India", type: "Industrial User" },
      { name: "African Industrial Chem", city: "Lagos", country: "Nigeria", type: "Chemical Importer" },
      { name: "Southeast Asia Chemicals", city: "Bangkok", country: "Thailand", type: "Chemical Distributor" }
    ]
  },
  live_animals: {
    shippers: [
      { name: "European Livestock AG", city: "Munich", country: "Germany", type: "Breeding Farm" },
      { name: "Australian Genetics Ltd", city: "Brisbane", country: "Australia", type: "Livestock Exporter" },
      { name: "American Breeding Corp", city: "Kansas City", country: "USA", type: "Breeding Operation" },
      { name: "Netherlands Poultry BV", city: "Utrecht", country: "Netherlands", type: "Poultry Breeder" }
    ],
    consignees: [
      { name: "Gulf States Agriculture", city: "Riyadh", country: "Saudi Arabia", type: "Agricultural Co" },
      { name: "Asian Livestock Imports", city: "Manila", country: "Philippines", type: "Livestock Importer" },
      { name: "African Farms Ltd", city: "Nairobi", country: "Kenya", type: "Agricultural Enterprise" },
      { name: "South American Ranches", city: "Buenos Aires", country: "Argentina", type: "Ranch Operation" }
    ]
  },
  ecommerce: {
    shippers: [
      { name: "Global Express Logistics", city: "Memphis", country: "USA", type: "Express Carrier" },
      { name: "Asia-Pacific Parcels", city: "Hong Kong", country: "Hong Kong", type: "Parcel Consolidator" },
      { name: "European Mail Services", city: "Leipzig", country: "Germany", type: "Postal Operator" },
      { name: "Digital Commerce Hub", city: "Shenzhen", country: "China", type: "E-Commerce Logistics" }
    ],
    consignees: [
      { name: "Regional Parcel Center", city: "Los Angeles", country: "USA", type: "Distribution Hub" },
      { name: "UK Mail Distribution", city: "London", country: "UK", type: "Postal Service" },
      { name: "Australian Post Logistics", city: "Sydney", country: "Australia", type: "Postal Operator" },
      { name: "Middle East Express", city: "Dubai", country: "UAE", type: "Express Delivery" }
    ]
  }
};

// Real-world company data (SIMULATED usage only — no logos/branding)
export const REAL_WORLD_COMPANIES: Record<
  string,
  { shippers: Array<{ name: string; city: string; country: string; type: string }>;
    consignees: Array<{ name: string; city: string; country: string; type: string }>; }
> = {
  general_freight: {
    shippers: [
      { name: "Kuehne+Nagel", city: "Schindellegi", country: "Switzerland", type: "Freight Forwarder" },
      { name: "DSV", city: "Hedehusene", country: "Denmark", type: "Freight Forwarder" },
      { name: "DB Schenker", city: "Essen", country: "Germany", type: "Logistics Provider" },
      { name: "Expeditors", city: "Seattle", country: "USA", type: "Freight Forwarder" },
      { name: "DHL Global Forwarding", city: "Bonn", country: "Germany", type: "Freight Forwarder" }
    ],
    consignees: [
      { name: "CEVA Logistics", city: "Marseille", country: "France", type: "3PL Provider" },
      { name: "GEODIS", city: "Levallois-Perret", country: "France", type: "3PL Provider" },
      { name: "Kerry Logistics", city: "Hong Kong", country: "Hong Kong", type: "Logistics Provider" }
    ]
  },

  pharmaceuticals: {
    shippers: [
      { name: "Pfizer", city: "New York", country: "USA", type: "Manufacturer" },
      { name: "Novartis", city: "Basel", country: "Switzerland", type: "Manufacturer" },
      { name: "Roche", city: "Basel", country: "Switzerland", type: "Manufacturer" },
      { name: "AstraZeneca", city: "Cambridge", country: "UK", type: "Manufacturer" },
      { name: "Merck & Co.", city: "Rahway", country: "USA", type: "Manufacturer" }
    ],
    consignees: [
      { name: "McKesson", city: "Irving", country: "USA", type: "Pharma Distributor" },
      { name: "Cardinal Health", city: "Dublin", country: "USA", type: "Pharma Distributor" },
      // AmerisourceBergen rebranded to Cencora
      { name: "Cencora", city: "Conshohocken", country: "USA", type: "Pharma Distributor" } // :contentReference[oaicite:2]{index=2}
    ]
  },

  electronics: {
    shippers: [
      { name: "Samsung Electronics", city: "Suwon", country: "South Korea", type: "Electronics Manufacturer" },
      { name: "TSMC", city: "Hsinchu", country: "Taiwan", type: "Chip Manufacturer" },
      { name: "Intel", city: "Santa Clara", country: "USA", type: "Chip Manufacturer" },
      { name: "Sony", city: "Tokyo", country: "Japan", type: "Electronics Manufacturer" },
      { name: "LG Electronics", city: "Seoul", country: "South Korea", type: "Electronics Manufacturer" }
    ],
    consignees: [
      { name: "Ingram Micro", city: "Irvine", country: "USA", type: "IT Distributor" },
      { name: "Arrow Electronics", city: "Centennial", country: "USA", type: "Electronics Distributor" },
      // Tech Data is now under/transitioned to TD SYNNEX branding
      { name: "TD SYNNEX", city: "Fremont", country: "USA", type: "IT Distributor" } // :contentReference[oaicite:3]{index=3}
    ]
  },

  automotive: {
    shippers: [
      { name: "Bosch", city: "Gerlingen", country: "Germany", type: "OEM Supplier" },
      { name: "Continental", city: "Hanover", country: "Germany", type: "OEM Supplier" },
      { name: "Denso", city: "Kariya", country: "Japan", type: "OEM Supplier" },
      { name: "Magna International", city: "Aurora", country: "Canada", type: "OEM Supplier" },
      { name: "ZF", city: "Friedrichshafen", country: "Germany", type: "OEM Supplier" }
    ],
    consignees: [
      { name: "Toyota Motor", city: "Toyota City", country: "Japan", type: "Vehicle Manufacturer" },
      { name: "Volkswagen", city: "Wolfsburg", country: "Germany", type: "Vehicle Manufacturer" },
      { name: "General Motors", city: "Detroit", country: "USA", type: "Vehicle Manufacturer" },
      { name: "Ford Motor Company", city: "Dearborn", country: "USA", type: "Vehicle Manufacturer" }
    ]
  },

  ecommerce: {
    shippers: [
      { name: "FedEx", city: "Memphis", country: "USA", type: "Express Carrier" },
      { name: "UPS", city: "Atlanta", country: "USA", type: "Express Carrier" },
      { name: "DHL Express", city: "Bonn", country: "Germany", type: "Express Carrier" }
    ],
    consignees: [
      { name: "Amazon Fulfillment", city: "Seattle", country: "USA", type: "E-Commerce Fulfillment" },
      { name: "Cainiao", city: "Hangzhou", country: "China", type: "E-Commerce Logistics" }
    ]
  }
};


const countryOf = (company: Company) => canonicalCountry(company.country);

/** Chance of making up a local company even when the tables have one, so a busy airport does not always show the same names. */
const MADE_UP_CHANCE = 0.25;
const REPEAT_PENALTY = 0.3;

/** How likely a curated manufacturer or distributor is next to a forwarder (forwarders carry most master waybills). */
const DIRECT_WEIGHT = 0.5;

export const getRandomCompany = (
  category: string,
  type: "shipper" | "consignee",
  usedCompanies: string[] = [],
  options: {
    /** real company names: forwarders and carriers from the airport's country first */
    useRealWorld?: boolean;
    rng?: Rng;
    /** the airport this company is "from": the company is in that airport's country */
    near?: Place | null;
  } = {}
): Company => {
  const { useRealWorld = false, rng = mathRng, near = null } = options;
  const penalty = (name: string) => (usedCompanies.includes(name) ? REPEAT_PENALTY : 1);

  const ficCat = FICTIONAL_COMPANIES[category] || FICTIONAL_COMPANIES.general_freight;
  const ficList: Company[] = type === "shipper" ? ficCat.shippers : ficCat.consignees;

  const realCat = REAL_WORLD_COMPANIES[category] || REAL_WORLD_COMPANIES.general_freight;
  const realList: Company[] = realCat ? (type === "shipper" ? realCat.shippers : realCat.consignees) : [];

  // Unknown airport: nothing to match, so any company will do (the ones already used are less likely).
  if (!near || !near.known) {
    return rng.weighted(useRealWorld && realList.length > 0 ? realList : ficList, c => penalty(c.name));
  }

  // Real names: the forwarders and carriers of the airport's country, and now and then a curated
  // manufacturer or distributor that is based there. Countries with nobody listed fall through to made-up names.
  if (useRealWorld) {
    const forwarders = realCompaniesFor(near, category);
    const direct = realList.filter(c => countryOf(c) === near.country);
    if (forwarders.length + direct.length > 0) {
      const pick = rng.weighted<{ name: string; type: string; direct?: Company }>(
        [...forwarders, ...direct.map(c => ({ name: c.name, type: c.type, direct: c }))],
        c => (c.direct ? DIRECT_WEIGHT : 1) * penalty(c.name)
      );
      if (pick.direct) return pick.direct;
      const { city, country } = pickCity(near, rng);
      return { name: pick.name, type: pick.type, city, country };
    }
  }

  // Fictional: the company has to be in the airport's country. Use the tables when they have someone there
  // who is not on the manifest yet; otherwise make one up.
  const ficLocal = ficList.filter(c => countryOf(c) === near.country && !usedCompanies.includes(c.name));
  if (ficLocal.length > 0 && !rng.chance(MADE_UP_CHANCE)) return rng.pick(ficLocal);

  return generateRegionalCompany(category, type, near, usedCompanies, rng);
};

// Generate realistic AWB (Air Waybill) number
// Format: XXX-XXXXXXXX (3-digit airline prefix + 8-digit serial)
// The prefix is the airline's three-digit accounting code. RELIABILITY: the table is from memory.
export const AWB_PREFIX_BY_OPERATOR: Record<string, string> = {
  GTI: '369', FDX: '023', UPS: '406', CLX: '172', BOX: '936', CKS: '088', ABW: '423', MAS: '232', CPA: '160',
  SQC: '618', QTR: '157', UAE: '176', ETH: '071', KAL: '180', DLH: '020', KLM: '074', AFR: '057', THY: '235',
  NCA: '933', ANA: '205', JAL: '131', EVA: '695', CAL: '297', ETD: '607', QFA: '081', AAL: '001', UAL: '016',
  DAL: '006', BAW: '125', ACA: '014'
};
/** Share of the waybills that carry the operating carrier's own prefix, when it is known. */
export const OWN_AWB_SHARE = 0.55;

export const generateAWBNumber = (rng: Rng = mathRng, operator = '') => {
  const airlinePrefixes = [
    '020', '074', '125', '176', '180', '215', '232', // Major cargo carriers
    '406', '427', '618', '695', '724', '856', '940'
  ];
  const own = AWB_PREFIX_BY_OPERATOR[String(operator).toUpperCase()];
  const prefix = own && rng.chance(OWN_AWB_SHARE) ? own : rng.pick(airlinePrefixes);
  const serial = 10000000 + rng.int(90000000);
  return `${prefix}-${serial}`;
};