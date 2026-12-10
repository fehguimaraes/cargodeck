// Hard rules: which commodities make sense on which routes.
// A commodity with no rule can go anywhere. A commodity with a rule is only generated when the
// route satisfies it, and a route that is unknown satisfies nothing (so it never gets them).
//
// Tags are the ones a Place carries (see RouteProfiles.ts): a region id, `country:<name>`,
// or a hub tag such as `atl_seafood`.
//
// Every category must keep at least one commodity without a rule, so a category can never run
// out of things to carry (a test checks it). Like RouteProfiles, this is data meant for review.

import type { RouteProfile } from './RouteProfiles';

export interface CommodityRule {
  /** the origin must carry at least one of these tags */
  from?: string[];
  /** the destination must carry at least one of these tags */
  to?: string[];
  /** origin OR destination must carry one of these tags (parts that follow the work) */
  either?: string[];
  /** the origin must carry none of these */
  notFrom?: string[];
  /** the destination must carry none of these */
  notTo?: string[];
  /** why, for the reviewer */
  why: string;
}

// Where fish are caught or farmed, and where they are eaten.
const SEA_SOURCES = ['southeast_asia', 'northeast_asia', 'oceania', 'south_america', 'latin_america', 'europe_south', 'nordics', 'uk_ireland', 'africa_sub', 'atl_seafood', 'pac_seafood'];
const SEAFOOD_MARKETS = ['northeast_asia', 'china', 'north_america', 'europe_west', 'europe_south', 'middle_east', 'southeast_asia', 'oceania', 'uk_ireland'];
const HORSE_NATIONS = ['uk_ireland', 'europe_west', 'north_america', 'oceania', 'middle_east', 'northeast_asia', 'south_america', 'country:South Africa'];

export const COMMODITY_RULES: Record<string, CommodityRule> = {
  // ---- Seafood ----
  'Fresh Atlantic salmon': {
    from: ['country:Norway', 'country:United Kingdom', 'country:Ireland', 'country:Iceland', 'chile_salmon', 'atl_seafood'],
    why: 'farmed in Norway, Scotland, Ireland, Iceland, Chile and Atlantic Canada'
  },
  'Live lobster shipment': {
    from: ['atl_seafood'],
    notTo: ['north_america'],
    why: 'lobster is flown out of the Maine/Maritimes fishery, to overseas markets'
  },
  'Frozen tuna loins': {
    from: ['northeast_asia', 'southeast_asia', 'oceania', 'south_america', 'latin_america', 'europe_south', 'africa_sub', 'pac_seafood'],
    why: 'tuna fishing and processing regions'
  },
  'Fresh oysters - temperature critical': {
    from: ['atl_seafood', 'pac_seafood', 'uk_ireland', 'country:France', 'oceania', 'country:Japan', 'country:South Korea'],
    why: 'oyster farming regions'
  },
  'King crab legs - frozen': {
    from: ['alaska_crab', 'russia_cis', 'country:Norway', 'country:Chile', 'king_crab'],
    why: 'king crab comes from Alaska, the Russian Far East, northern Norway and Patagonia'
  },
  'Fresh prawns': {
    from: ['southeast_asia', 'south_asia', 'latin_america', 'south_america', 'oceania', 'country:Mozambique'],
    why: 'tropical prawn farming and fishing'
  },
  'Sashimi-grade fish': {
    from: SEA_SOURCES,
    to: SEAFOOD_MARKETS,
    why: 'sushi-quality fish flies from fishing regions to markets that pay for it'
  },
  'Live shellfish': {
    from: ['atl_seafood', 'pac_seafood', 'uk_ireland', 'country:France', 'europe_south', 'oceania', 'country:Chile'],
    to: ['china', 'northeast_asia', 'southeast_asia', 'europe_west', 'europe_south', 'middle_east'],
    why: 'live shellfish: short, high-value routes into big markets'
  },

  // ---- Live animals ----
  'Racing horses': {
    from: HORSE_NATIONS,
    to: HORSE_NATIONS,
    why: 'horses fly between racing nations'
  },
  'Tropical fish': {
    from: ['southeast_asia', 'south_america', 'latin_america', 'china', 'south_asia', 'oceania', 'country:United States', 'country:Tanzania'],
    why: 'ornamental fish are bred and caught in the tropics'
  },
  'Aquarium specimens': {
    from: ['southeast_asia', 'south_america', 'latin_america', 'china', 'south_asia', 'oceania', 'country:United States', 'country:Tanzania'],
    why: 'ornamental fish are bred and caught in the tropics'
  },
  'Exotic birds': {
    from: ['southeast_asia', 'south_america', 'latin_america', 'africa_sub', 'middle_east'],
    notTo: ['oceania'],
    why: 'Australia and New Zealand effectively do not import birds'
  },

  // ---- Industrial / electronics ----
  'Semiconductor wafers': {
    from: ['northeast_asia', 'china', 'southeast_asia', 'north_america', 'europe_west', 'country:Israel'],
    to: ['northeast_asia', 'china', 'southeast_asia', 'north_america', 'europe_west', 'latin_america'],
    why: 'wafers go from fabs to packaging plants, both in a handful of regions'
  },
  'Mining equipment parts': {
    either: ['africa_sub', 'oceania', 'south_america', 'central_asia', 'russia_cis', 'country:Canada', 'country:Indonesia'],
    why: 'spares go to mines (or come back from them)'
  },

  // ---- Textiles ----
  'Luxury textiles': {
    from: ['europe_south', 'europe_west', 'uk_ireland', 'northeast_asia', 'south_asia', 'china'],
    why: 'luxury mills and fashion houses'
  },
  'Leather goods': {
    from: ['europe_south', 'south_asia', 'south_america', 'china', 'southeast_asia', 'latin_america', 'africa_north'],
    why: 'tanneries and leather manufacturing'
  },
  'Footwear shipment': {
    from: ['china', 'southeast_asia', 'south_asia', 'europe_south', 'latin_america', 'south_america'],
    why: 'footwear manufacturing'
  }
};

const hasAny = (tags: string[], wanted: string[]) => wanted.some(tag => tags.includes(tag));

/** Does this route allow this commodity? Commodities with no rule are always allowed. */
export const isCommodityAllowed = (description: string, route: RouteProfile): boolean => {
  const rule = COMMODITY_RULES[description];
  if (!rule) return true;

  const from = route.origin.tags;
  const to = route.destination.tags;

  if (rule.from && !hasAny(from, rule.from)) return false;
  if (rule.to && !hasAny(to, rule.to)) return false;
  if (rule.either && !hasAny(from, rule.either) && !hasAny(to, rule.either)) return false;
  if (rule.notFrom && hasAny(from, rule.notFrom)) return false;
  if (rule.notTo && hasAny(to, rule.notTo)) return false;
  return true;
};
