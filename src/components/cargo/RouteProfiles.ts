// Where a flight goes decides what it carries.
// An ICAO code becomes a "place" (region, country, tags). Two places make a route profile,
// and the profile turns into a weight per cargo category. Hard commodity exclusions live in
// CommodityRules.ts and use the same tags.
//
// All of this is DATA, meant to be reviewed and corrected. Changing a number or a prefix changes
// what a seed generates, so bump DATA_VERSION in Random.ts when you do.

export interface Region {
  name: string;
  /** what this region tends to SEND, per category (missing = 1) */
  export: Record<string, number>;
  /** what this region tends to WANT, per category (missing = 1) */
  import: Record<string, number>;
}

export const REGIONS: Record<string, Region> = {
  north_america: {
    name: 'North America',
    export: { pharmaceuticals: 1.5, electronics: 1.2, industrial_machinery: 1.5, automotive: 1.2, ecommerce: 1.5, dangerous_goods: 1.2, textiles: 0.3 },
    import: { electronics: 1.5, textiles: 1.8, automotive: 1.2, ecommerce: 1.4, seafood: 1.3 }
  },
  latin_america: {
    name: 'Mexico, Central America & Caribbean',
    export: { automotive: 1.5, electronics: 1.2, textiles: 1.2, seafood: 1, industrial_machinery: 0.8, ecommerce: 0.5, pharmaceuticals: 0.4 },
    import: { industrial_machinery: 1.3, pharmaceuticals: 1.3, electronics: 1.3 }
  },
  south_america: {
    name: 'South America',
    export: { seafood: 1.8, live_animals: 1.3, textiles: 0.8, automotive: 0.7, pharmaceuticals: 0.5, industrial_machinery: 0.5, electronics: 0.3 },
    import: { industrial_machinery: 1.5, pharmaceuticals: 1.5, electronics: 1.5, automotive: 1.3 }
  },
  uk_ireland: {
    name: 'UK & Ireland',
    export: { pharmaceuticals: 2, seafood: 1.3, industrial_machinery: 1, automotive: 0.8, electronics: 0.7, textiles: 0.6 },
    import: { electronics: 1.4, textiles: 1.4, seafood: 1.2, ecommerce: 1.3 }
  },
  europe_west: {
    name: 'Western Europe',
    export: { pharmaceuticals: 2, industrial_machinery: 2, automotive: 1.8, ecommerce: 1.2, electronics: 0.8, seafood: 0.5 },
    import: { electronics: 1.4, textiles: 1.5, ecommerce: 1.4, seafood: 1.2 }
  },
  europe_south: {
    name: 'Southern Europe',
    export: { textiles: 1.8, seafood: 1.5, pharmaceuticals: 1, automotive: 1, industrial_machinery: 0.8, electronics: 0.4 },
    import: { electronics: 1.3, ecommerce: 1.2 }
  },
  nordics: {
    name: 'Nordics',
    export: { seafood: 3, industrial_machinery: 1.2, pharmaceuticals: 1.2, automotive: 0.5, electronics: 0.6, ecommerce: 0.5, textiles: 0.3, live_animals: 0.3 },
    import: { electronics: 1.4, ecommerce: 1.3, textiles: 1.3 }
  },
  europe_east: {
    name: 'Eastern Europe',
    export: { automotive: 2, industrial_machinery: 1.2, textiles: 1, electronics: 1, pharmaceuticals: 0.6, ecommerce: 0.8, seafood: 0.2 },
    import: { electronics: 1.3, pharmaceuticals: 1.3 }
  },
  russia_cis: {
    name: 'Russia & CIS',
    export: { dangerous_goods: 1.5, seafood: 1.5, industrial_machinery: 1, ecommerce: 0.3, pharmaceuticals: 0.2, electronics: 0.2, textiles: 0.2, automotive: 0.2 },
    import: { electronics: 1.4, pharmaceuticals: 1.4, automotive: 1.3, industrial_machinery: 1.3 }
  },
  central_asia: {
    name: 'Central Asia & Caucasus',
    export: { industrial_machinery: 0.8, textiles: 0.8, ecommerce: 0.3, electronics: 0.2, pharmaceuticals: 0.2, automotive: 0.2, seafood: 0.1 },
    import: { industrial_machinery: 1.6, electronics: 1.4, automotive: 1.4, pharmaceuticals: 1.4, ecommerce: 1.2 }
  },
  middle_east: {
    name: 'Middle East',
    export: { general_freight: 1.5, live_animals: 1, ecommerce: 1, pharmaceuticals: 0.8, textiles: 0.6, electronics: 0.6, seafood: 0.4, industrial_machinery: 0.4, automotive: 0.3 },
    import: { general_freight: 1.5, seafood: 1.5, ecommerce: 1.5, live_animals: 1.5, industrial_machinery: 1.3, electronics: 1.3, automotive: 1.2, pharmaceuticals: 1.2, textiles: 1.2 }
  },
  africa_north: {
    name: 'North Africa',
    export: { textiles: 1.2, seafood: 0.8, pharmaceuticals: 0.4, electronics: 0.2, industrial_machinery: 0.3, automotive: 0.4 },
    import: { pharmaceuticals: 1.5, electronics: 1.4, industrial_machinery: 1.4, automotive: 1.3 }
  },
  africa_sub: {
    name: 'Sub-Saharan Africa',
    export: { seafood: 0.8, live_animals: 1.2, textiles: 0.4, industrial_machinery: 0.3, electronics: 0.2, ecommerce: 0.2, pharmaceuticals: 0.2, automotive: 0.1 },
    import: { industrial_machinery: 2, pharmaceuticals: 1.8, electronics: 1.5, automotive: 1.5, general_freight: 1.5, dangerous_goods: 1.2, ecommerce: 0.8, seafood: 0.3 }
  },
  south_asia: {
    name: 'South Asia',
    export: { pharmaceuticals: 2, textiles: 2.5, seafood: 1.2, automotive: 0.8, industrial_machinery: 0.6, ecommerce: 0.6, electronics: 0.5 },
    import: { electronics: 1.5, industrial_machinery: 1.4, dangerous_goods: 1.2 }
  },
  china: {
    name: 'China',
    export: { ecommerce: 2.2, electronics: 2, textiles: 1.8, industrial_machinery: 1.2, dangerous_goods: 1.2, automotive: 1, pharmaceuticals: 0.8, seafood: 0.5, live_animals: 0.3 },
    import: { seafood: 1.8, pharmaceuticals: 1.5, industrial_machinery: 1.2, automotive: 1.2 }
  },
  northeast_asia: {
    name: 'Northeast Asia',
    export: { electronics: 2.5, automotive: 1.8, industrial_machinery: 1.5, ecommerce: 1.5, seafood: 1.2, pharmaceuticals: 1, textiles: 0.5, live_animals: 0.3 },
    import: { seafood: 2, pharmaceuticals: 1.3, textiles: 1.2 }
  },
  southeast_asia: {
    name: 'Southeast Asia',
    export: { seafood: 1.8, textiles: 1.5, electronics: 1.5, live_animals: 1.5, ecommerce: 1.2, automotive: 1, industrial_machinery: 0.6 },
    import: { industrial_machinery: 1.3, pharmaceuticals: 1.3, automotive: 1.2 }
  },
  oceania: {
    name: 'Oceania',
    export: { seafood: 1.5, live_animals: 1.5, pharmaceuticals: 0.6, industrial_machinery: 0.7, automotive: 0.3, electronics: 0.3, textiles: 0.3 },
    import: { electronics: 1.6, automotive: 1.5, textiles: 1.5, ecommerce: 1.4, industrial_machinery: 1.2 }
  },
  unknown: { name: 'Unknown region', export: {}, import: {} }
};

// ---------------------------------------------------------------------------------------------
// ICAO prefixes. "XX:region:Country" for 2 letters; one-letter entries are the fallback.
// ---------------------------------------------------------------------------------------------
const PREFIX_TABLE = `
AG:oceania:Solomon Islands|AN:oceania:Nauru|AY:oceania:Papua New Guinea
BG:nordics:Greenland|BI:nordics:Iceland|BK:europe_east:Kosovo
CY:north_america:Canada|CZ:north_america:Canada
DA:africa_north:Algeria|DT:africa_north:Tunisia|DN:africa_sub:Nigeria|DG:africa_sub:Ghana|DI:africa_sub:Ivory Coast|DB:africa_sub:Benin|DF:africa_sub:Burkina Faso|DR:africa_sub:Niger|DX:africa_sub:Togo
EB:europe_west:Belgium|ED:europe_west:Germany|ET:europe_west:Germany|EH:europe_west:Netherlands|EL:europe_west:Luxembourg|EF:nordics:Finland|EG:uk_ireland:United Kingdom|EI:uk_ireland:Ireland|EK:nordics:Denmark|EN:nordics:Norway|ES:nordics:Sweden|EP:europe_east:Poland|EV:europe_east:Latvia|EY:europe_east:Lithuania|EE:europe_east:Estonia
FA:africa_sub:South Africa|FB:africa_sub:Botswana|FC:africa_sub:Congo|FD:africa_sub:Eswatini|FI:africa_sub:Mauritius|FK:africa_sub:Cameroon|FL:africa_sub:Zambia|FM:africa_sub:Madagascar|FN:africa_sub:Angola|FO:africa_sub:Gabon|FQ:africa_sub:Mozambique|FS:africa_sub:Seychelles|FV:africa_sub:Zimbabwe|FW:africa_sub:Malawi|FY:africa_sub:Namibia|FZ:africa_sub:DR Congo
GA:africa_sub:Mali|GB:africa_sub:Gambia|GC:europe_south:Spain|GE:europe_south:Spain|GM:africa_north:Morocco|GO:africa_sub:Senegal|GL:africa_sub:Liberia|GF:africa_sub:Sierra Leone|GU:africa_sub:Guinea|GV:africa_sub:Cape Verde
HA:africa_sub:Ethiopia|HB:africa_sub:Burundi|HC:africa_sub:Somalia|HD:africa_sub:Djibouti|HE:africa_north:Egypt|HK:africa_sub:Kenya|HL:africa_north:Libya|HR:africa_sub:Rwanda|HS:africa_sub:Sudan|HT:africa_sub:Tanzania|HU:africa_sub:Uganda
LA:europe_east:Albania|LB:europe_east:Bulgaria|LC:middle_east:Cyprus|LD:europe_east:Croatia|LE:europe_south:Spain|LF:europe_west:France|LG:europe_south:Greece|LH:europe_east:Hungary|LI:europe_south:Italy|LJ:europe_east:Slovenia|LK:europe_east:Czechia|LL:middle_east:Israel|LM:europe_south:Malta|LO:europe_west:Austria|LP:europe_south:Portugal|LQ:europe_east:Bosnia|LR:europe_east:Romania|LS:europe_west:Switzerland|LT:europe_south:Turkey|LU:europe_east:Moldova|LW:europe_east:North Macedonia|LY:europe_east:Serbia|LZ:europe_east:Slovakia
MM:latin_america:Mexico|MP:latin_america:Panama|MR:latin_america:Costa Rica|MG:latin_america:Guatemala|MD:latin_america:Dominican Republic|MK:latin_america:Jamaica|MU:latin_america:Cuba|MY:latin_america:Bahamas
NZ:oceania:New Zealand|NF:oceania:Fiji|NT:oceania:French Polynesia|NW:oceania:New Caledonia
OA:south_asia:Afghanistan|OP:south_asia:Pakistan|OB:middle_east:Bahrain|OE:middle_east:Saudi Arabia|OI:middle_east:Iran|OJ:middle_east:Jordan|OK:middle_east:Kuwait|OL:middle_east:Lebanon|OM:middle_east:United Arab Emirates|OO:middle_east:Oman|OR:middle_east:Iraq|OT:middle_east:Qatar
PA:north_america:United States|PH:north_america:United States|PG:oceania:Guam
RJ:northeast_asia:Japan|RO:northeast_asia:Japan|RK:northeast_asia:South Korea|RC:northeast_asia:Taiwan|RP:southeast_asia:Philippines
SA:south_america:Argentina|SB:south_america:Brazil|SD:south_america:Brazil|SC:south_america:Chile|SE:south_america:Ecuador|SK:south_america:Colombia|SP:south_america:Peru|SU:south_america:Uruguay|SV:south_america:Venezuela|SG:south_america:Paraguay|SL:south_america:Bolivia
TJ:north_america:Puerto Rico|TI:north_america:US Virgin Islands
UA:central_asia:Kazakhstan|UB:central_asia:Azerbaijan|UD:central_asia:Armenia|UG:central_asia:Georgia|UK:europe_east:Ukraine|UM:europe_east:Belarus|UT:central_asia:Uzbekistan
VA:south_asia:India|VE:south_asia:India|VI:south_asia:India|VO:south_asia:India|VC:south_asia:Sri Lanka|VG:south_asia:Bangladesh|VN:south_asia:Nepal|VR:south_asia:Maldives|VD:southeast_asia:Cambodia|VL:southeast_asia:Laos|VT:southeast_asia:Thailand|VV:southeast_asia:Vietnam|VY:southeast_asia:Myanmar|VH:northeast_asia:Hong Kong|VM:northeast_asia:Macau
WA:southeast_asia:Indonesia|WI:southeast_asia:Indonesia|WB:southeast_asia:Malaysia|WM:southeast_asia:Malaysia|WS:southeast_asia:Singapore|WP:southeast_asia:Timor-Leste
ZK:northeast_asia:North Korea|ZM:central_asia:Mongolia
`;

// One-letter fallback: [region, country]
const LETTER_FALLBACK: Record<string, [string, string]> = {
  K: ['north_america', 'United States'], C: ['north_america', 'Canada'], P: ['oceania', 'Pacific'],
  Y: ['oceania', 'Australia'], N: ['oceania', 'Pacific'],
  U: ['russia_cis', 'Russia'], Z: ['china', 'China'],
  M: ['latin_america', 'Central America'], T: ['latin_america', 'Caribbean'],
  S: ['south_america', 'South America'], F: ['africa_sub', 'Africa'], G: ['africa_sub', 'West Africa'],
  H: ['africa_sub', 'East Africa'], D: ['africa_sub', 'West Africa'],
  V: ['south_asia', 'India'], W: ['southeast_asia', 'Southeast Asia'], R: ['northeast_asia', 'Northeast Asia'],
  O: ['middle_east', 'Middle East'], L: ['europe_south', 'Europe'], E: ['europe_west', 'Europe'], A: ['oceania', 'Pacific']
};

const PREFIXES: Record<string, [string, string]> = {};
for (const entry of PREFIX_TABLE.split(/[|\n]/).map(s => s.trim()).filter(Boolean)) {
  const [prefix, region, country] = entry.split(':');
  PREFIXES[prefix] = [region, country];
}

// ---------------------------------------------------------------------------------------------
// Hubs: airports whose role matters more than their country. `tags` feed the commodity rules,
// `boost` multiplies what the airport exports (a freighter hub moves more of some things).
// ---------------------------------------------------------------------------------------------
export interface Hub {
  name: string;
  tags?: string[];
  boost?: Record<string, number>;
}

export const HUBS: Record<string, Hub> = {
  // North America
  KBOS: { name: 'Boston', tags: ['atl_seafood'], boost: { seafood: 2 } },
  KPWM: { name: 'Portland (ME)', tags: ['atl_seafood'], boost: { seafood: 2 } },
  CYHZ: { name: 'Halifax', tags: ['atl_seafood'], boost: { seafood: 3 } },
  CYQX: { name: 'Gander', tags: ['atl_seafood'], boost: { seafood: 2 } },
  CYYT: { name: "St. John's", tags: ['atl_seafood'], boost: { seafood: 2 } },
  CYSJ: { name: 'Saint John', tags: ['atl_seafood'], boost: { seafood: 2 } },
  KSEA: { name: 'Seattle', tags: ['pac_seafood'], boost: { seafood: 2 } },
  CYVR: { name: 'Vancouver', tags: ['pac_seafood'], boost: { seafood: 1.8 } },
  PANC: { name: 'Anchorage', tags: ['pac_seafood', 'alaska_crab'], boost: { seafood: 3, general_freight: 1.5 } },
  KMEM: { name: 'Memphis', boost: { ecommerce: 1.6, general_freight: 1.3 } },
  KSDF: { name: 'Louisville', boost: { ecommerce: 1.8, general_freight: 1.3 } },
  KORD: { name: "Chicago O'Hare", boost: { general_freight: 1.3 } },
  KJFK: { name: 'New York JFK', boost: { pharmaceuticals: 1.3, general_freight: 1.2 } },
  KATL: { name: 'Atlanta', boost: { pharmaceuticals: 1.5 } },
  KMIA: { name: 'Miami', boost: { live_animals: 1.5, seafood: 1.3 } },
  KLAX: { name: 'Los Angeles', boost: { electronics: 1.4, ecommerce: 1.3 } },
  KSFO: { name: 'San Francisco', boost: { electronics: 1.6 } },
  KPHX: { name: 'Phoenix', boost: { electronics: 1.8 } },
  KDFW: { name: 'Dallas/Fort Worth', boost: { industrial_machinery: 1.3 } },
  // Latin America
  MMGL: { name: 'Guadalajara', boost: { electronics: 2 } },
  MMMX: { name: 'Mexico City', boost: { automotive: 1.3 } },
  SCEL: { name: 'Santiago', tags: ['chile_salmon'], boost: { seafood: 3 } },
  SCTE: { name: 'Puerto Montt', tags: ['chile_salmon'], boost: { seafood: 4 } },
  SCCI: { name: 'Punta Arenas', boost: { seafood: 2 } },
  SKBO: { name: 'Bogotá', boost: { live_animals: 1.3 } },
  SBGR: { name: 'São Paulo', boost: { industrial_machinery: 1.4 } },
  // Europe
  ELLX: { name: 'Luxembourg', boost: { general_freight: 1.4, pharmaceuticals: 1.6 } },
  EBLG: { name: 'Liège', boost: { ecommerce: 1.8 } },
  EDDP: { name: 'Leipzig', boost: { ecommerce: 1.6, general_freight: 1.3 } },
  EDDK: { name: 'Cologne', boost: { ecommerce: 1.6 } },
  EDDF: { name: 'Frankfurt', boost: { pharmaceuticals: 1.5, general_freight: 1.2 } },
  EHAM: { name: 'Amsterdam', boost: { live_animals: 1.3, pharmaceuticals: 1.2 } },
  EIDW: { name: 'Dublin', boost: { pharmaceuticals: 1.6 } },
  ENGM: { name: 'Oslo', boost: { seafood: 1.5 } },
  ENBR: { name: 'Bergen', boost: { seafood: 3 } },
  ENKR: { name: 'Kirkenes', tags: ['king_crab'], boost: { seafood: 4 } },
  ENTC: { name: 'Tromsø', boost: { seafood: 3 } },
  LTFM: { name: 'Istanbul', boost: { general_freight: 1.4, ecommerce: 1.3 } },
  // Russia / Far East Russia (king crab)
  UHPP: { name: 'Petropavlovsk-Kamchatsky', boost: { seafood: 5 } },
  UHWW: { name: 'Vladivostok', boost: { seafood: 3 } },
  // Middle East
  OMDB: { name: 'Dubai', boost: { general_freight: 1.4, live_animals: 1.2 } },
  OMDW: { name: 'Dubai World Central', boost: { general_freight: 1.5 } },
  OTHH: { name: 'Doha', boost: { general_freight: 1.5, live_animals: 1.3, pharmaceuticals: 1.2 } },
  // Asia
  VHHH: { name: 'Hong Kong', boost: { electronics: 1.6, ecommerce: 1.6, pharmaceuticals: 1.2 } },
  RCTP: { name: 'Taipei', boost: { electronics: 1.8 } },
  RKSI: { name: 'Seoul Incheon', boost: { electronics: 1.3, ecommerce: 1.3 } },
  RJAA: { name: 'Tokyo Narita', boost: { electronics: 1.3 } },
  ZSPD: { name: 'Shanghai Pudong', boost: { ecommerce: 1.3, electronics: 1.3 } },
  ZGGG: { name: 'Guangzhou', boost: { ecommerce: 1.5, textiles: 1.4 } },
  ZGSZ: { name: 'Shenzhen', boost: { electronics: 1.8, ecommerce: 1.5 } },
  WSSS: { name: 'Singapore', boost: { electronics: 1.5, pharmaceuticals: 1.5 } },
  VTBS: { name: 'Bangkok', boost: { seafood: 1.3, automotive: 1.3 } },
  VGHS: { name: 'Dhaka', boost: { textiles: 3 } },
  VABB: { name: 'Mumbai', boost: { pharmaceuticals: 1.4, textiles: 1.2 } },
  VOMM: { name: 'Chennai', boost: { automotive: 1.6 } },
  // Oceania / Africa
  YSSY: { name: 'Sydney', boost: { seafood: 1.2 } },
  FAOR: { name: 'Johannesburg', boost: { live_animals: 1.3 } },
  HKJK: { name: 'Nairobi', boost: { live_animals: 1.2 } }
};

// ---------------------------------------------------------------------------------------------
// Resolution
// ---------------------------------------------------------------------------------------------
export interface Place {
  icao: string;
  /** false when the code could not be placed at all (typo, IATA code, empty) */
  known: boolean;
  region: string;
  regionName: string;
  country: string | null;
  hub: string | null;
  /** region id, `country:<name>`, and the hub's own tags. Commodity rules match against these. */
  tags: string[];
  boost: Record<string, number>;
}

export const resolvePlace = (code: string | null | undefined): Place => {
  const icao = (code || '').trim().toUpperCase();
  const hub = HUBS[icao];

  let region = 'unknown';
  let country: string | null = null;
  if (/^[A-Z]{4}$/.test(icao)) {
    const hit = PREFIXES[icao.slice(0, 2)] || LETTER_FALLBACK[icao[0]];
    if (hit) [region, country] = hit;
  }

  const known = region !== 'unknown';
  const tags = known ? [region, `country:${country}`, ...(hub?.tags || [])] : [];
  return {
    icao,
    known,
    region,
    regionName: REGIONS[region].name,
    country,
    hub: hub?.name || null,
    tags,
    boost: hub?.boost || {}
  };
};

export interface RouteProfile {
  origin: Place;
  destination: Place;
  /** "Northeast Asia → Western Europe", or null when neither end is known */
  summary: string | null;
}

export const resolveRoute = (origin?: string | null, destination?: string | null): RouteProfile => {
  const from = resolvePlace(origin);
  const to = resolvePlace(destination);
  const describe = (p: Place) => (p.hub ? `${p.hub} (${p.regionName})` : p.regionName);
  return {
    origin: from,
    destination: to,
    summary: from.known || to.known ? `${describe(from)} → ${describe(to)}` : null
  };
};

/** The profile used when no route is known: nothing is favoured, restricted commodities are out. */
export const NO_ROUTE: RouteProfile = resolveRoute('', '');

/**
 * How much this route favours a cargo category: what the origin exports (with hub boost) times
 * the square root of what the destination wants (the origin matters more than the destination).
 */
export const routeCategoryWeight = (route: RouteProfile, category: string): number => {
  const exportMult = (REGIONS[route.origin.region].export[category] ?? 1) * (route.origin.boost[category] ?? 1);
  const importMult = REGIONS[route.destination.region].import[category] ?? 1;
  return exportMult * Math.sqrt(importMult);
};

/** How common each category is before the route is considered (a freighter is mostly general cargo and parcels). */
export const BASE_CATEGORY_WEIGHT: Record<string, number> = {
  general_freight: 3,
  ecommerce: 2.5,
  electronics: 1.5,
  pharmaceuticals: 1.2,
  textiles: 1.2,
  automotive: 1,
  industrial_machinery: 1,
  seafood: 1,
  dangerous_goods: 0.8,
  live_animals: 0.4
};

export const categoryWeight = (route: RouteProfile, category: string): number =>
  (BASE_CATEGORY_WEIGHT[category] ?? 1) * routeCategoryWeight(route, category);

/** Every tag a place can carry. Used to catch typos in the commodity rules. */
export const knownTags = (): Set<string> => {
  const tags = new Set<string>(Object.keys(REGIONS));
  for (const [, country] of Object.values(PREFIXES)) tags.add(`country:${country}`);
  for (const [, country] of Object.values(LETTER_FALLBACK)) tags.add(`country:${country}`);
  for (const hub of Object.values(HUBS)) hub.tags?.forEach(t => tags.add(t));
  return tags;
};

/** Region ids that the ICAO table points to (for integrity tests). */
export const prefixRegions = (): string[] => [
  ...Object.values(PREFIXES).map(([region]) => region),
  ...Object.values(LETTER_FALLBACK).map(([region]) => region)
];

// Company data writes some countries in short form.
const COUNTRY_ALIASES: Record<string, string> = { USA: 'United States', UAE: 'United Arab Emirates', UK: 'United Kingdom' };

/** Region of a country as written in the company tables (null when it is not one CargoDeck knows). */
export const regionOfCountry = (country: string | null | undefined): string | null => {
  if (!country) return null;
  const name = COUNTRY_ALIASES[country] || country;
  for (const [region, known] of [...Object.values(PREFIXES), ...Object.values(LETTER_FALLBACK)]) {
    if (known === name) return region;
  }
  return null;
};

/** Canonical country name (the one a Place carries), for matching companies to airports. */
export const canonicalCountry = (country: string | null | undefined): string | null =>
  country ? COUNTRY_ALIASES[country] || country : null;
