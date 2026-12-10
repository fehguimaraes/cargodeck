// Fictional shippers and consignees made on demand for any country, so a flight out of São Paulo
// ships from Brazil even though the curated company tables have nobody there.
// Names are generic descriptions ("<city> <product> <legal form>") and stand for no real company.
// Like the other data tables this is meant for review; changing it changes what a seed generates.

import type { Rng } from './Random';
import type { Place } from './RouteProfiles';

export interface Company { name: string; city: string; country: string; type: string }

// "Country|City, City, City|legal form"
const COUNTRY_TABLE = `
United States|Chicago, Atlanta, Dallas, Los Angeles, Seattle, Houston, Newark, Cincinnati, Denver|Inc.
Canada|Toronto, Vancouver, Halifax, Montréal, Calgary|Inc.
Mexico|Mexico City, Guadalajara, Monterrey, Querétaro, Puebla|S.A. de C.V.
Brazil|São Paulo, Campinas, Rio de Janeiro, Manaus, Curitiba|Ltda.
Argentina|Buenos Aires, Córdoba, Rosario|S.A.
Chile|Santiago, Puerto Montt, Valparaíso|S.A.
Colombia|Bogotá, Medellín, Cali|S.A.S.
Peru|Lima, Arequipa|S.A.C.
Panama|Panama City, Colón|S.A.
Dominican Republic|Santo Domingo, Santiago de los Caballeros|S.R.L.
Jamaica|Kingston, Montego Bay|Ltd
Costa Rica|San José, Heredia|S.A.
Guatemala|Guatemala City, Quetzaltenango|S.A.
United Kingdom|London, Manchester, Birmingham, Glasgow, East Midlands|Ltd
Ireland|Dublin, Cork, Shannon|Ltd
Germany|Frankfurt, Munich, Hamburg, Leipzig, Cologne, Stuttgart|GmbH
France|Paris, Lyon, Marseille, Toulouse|SAS
Netherlands|Amsterdam, Rotterdam, Eindhoven|B.V.
Belgium|Brussels, Antwerp, Liège|N.V.
Luxembourg|Luxembourg City|S.A.
Switzerland|Zürich, Basel, Geneva|AG
Austria|Vienna, Linz, Graz|GmbH
Spain|Madrid, Barcelona, Zaragoza, Vigo, Valencia|S.A.
Portugal|Lisbon, Porto|Lda.
Italy|Milan, Rome, Turin, Bologna|S.p.A.
Greece|Athens, Thessaloniki|S.A.
Turkey|Istanbul, Ankara, Izmir|A.Ş.
Norway|Oslo, Bergen, Tromsø, Ålesund|AS
Sweden|Stockholm, Gothenburg, Malmö|AB
Denmark|Copenhagen, Aarhus|A/S
Finland|Helsinki, Tampere|Oy
Iceland|Reykjavík, Keflavík|ehf.
Poland|Warsaw, Katowice, Gdańsk|Sp. z o.o.
Czechia|Prague, Brno|s.r.o.
Hungary|Budapest, Debrecen|Kft.
Romania|Bucharest, Cluj-Napoca|S.R.L.
Bulgaria|Sofia, Plovdiv|EOOD
Ukraine|Kyiv, Lviv|LLC
Serbia|Belgrade, Niš|d.o.o.
Croatia|Zagreb, Split|d.o.o.
Russia|Moscow, Saint Petersburg, Vladivostok, Novosibirsk|LLC
Kazakhstan|Almaty, Astana|LLP
Uzbekistan|Tashkent, Samarkand|LLC
Georgia|Tbilisi, Batumi|LLC
Azerbaijan|Baku|LLC
Armenia|Yerevan|LLC
Mongolia|Ulaanbaatar|LLC
United Arab Emirates|Dubai, Abu Dhabi, Sharjah|LLC
Saudi Arabia|Riyadh, Jeddah, Dammam|LLC
Qatar|Doha|W.L.L.
Kuwait|Kuwait City|K.S.C.
Bahrain|Manama|W.L.L.
Oman|Muscat, Sohar|LLC
Israel|Tel Aviv, Haifa|Ltd
Jordan|Amman, Aqaba|LLC
Iran|Tehran, Isfahan|Co.
Iraq|Baghdad, Basra|Co.
Lebanon|Beirut|S.A.L.
Cyprus|Larnaca, Limassol|Ltd
Egypt|Cairo, Alexandria|S.A.E.
Morocco|Casablanca, Tangier|S.A.
Algeria|Algiers, Oran|S.P.A.
Tunisia|Tunis, Sfax|S.A.R.L.
Libya|Tripoli, Benghazi|Co.
South Africa|Johannesburg, Cape Town, Durban|(Pty) Ltd
Kenya|Nairobi, Mombasa|Ltd
Nigeria|Lagos, Abuja|Ltd
Ghana|Accra, Tema|Ltd
Ethiopia|Addis Ababa|PLC
Tanzania|Dar es Salaam, Arusha|Ltd
Uganda|Kampala, Entebbe|Ltd
Angola|Luanda|Lda.
Mozambique|Maputo, Beira|Lda.
Senegal|Dakar|S.A.
Ivory Coast|Abidjan|S.A.
Zambia|Lusaka, Ndola|Ltd
Zimbabwe|Harare, Bulawayo|(Pvt) Ltd
Namibia|Windhoek, Walvis Bay|(Pty) Ltd
Botswana|Gaborone|(Pty) Ltd
Mauritius|Port Louis|Ltd
Rwanda|Kigali|Ltd
Madagascar|Antananarivo|S.A.
Cameroon|Douala, Yaoundé|S.A.
DR Congo|Kinshasa, Lubumbashi|S.A.
India|Mumbai, Delhi, Chennai, Bengaluru, Hyderabad, Kolkata|Pvt Ltd
Pakistan|Karachi, Lahore|(Pvt) Ltd
Bangladesh|Dhaka, Chittagong|Ltd
Sri Lanka|Colombo|(Pvt) Ltd
Nepal|Kathmandu|Pvt Ltd
China|Shanghai, Shenzhen, Guangzhou, Beijing, Chengdu, Zhengzhou, Tianjin|Co., Ltd.
Hong Kong|Hong Kong, Kowloon|Ltd
Macau|Macau|Ltd
Taiwan|Taipei, Taoyuan, Hsinchu, Kaohsiung|Co., Ltd.
Japan|Tokyo, Osaka, Nagoya, Yokohama, Fukuoka|Co., Ltd.
South Korea|Seoul, Incheon, Busan|Co., Ltd.
Thailand|Bangkok, Chonburi|Co., Ltd.
Vietnam|Ho Chi Minh City, Hanoi, Haiphong|Co., Ltd
Singapore|Singapore|Pte Ltd
Malaysia|Kuala Lumpur, Penang, Johor Bahru|Sdn Bhd
Indonesia|Jakarta, Surabaya, Medan|PT
Philippines|Manila, Cebu|Inc.
Cambodia|Phnom Penh|Co., Ltd
Myanmar|Yangon|Co., Ltd
Laos|Vientiane|Co., Ltd
Australia|Sydney, Melbourne, Brisbane, Perth, Hobart|Pty Ltd
New Zealand|Auckland, Christchurch|Ltd
Fiji|Nadi, Suva|Pte Ltd
Papua New Guinea|Port Moresby, Lae|Ltd
`;

interface CountryInfo { cities: string[]; suffix: string }
const COUNTRIES: Record<string, CountryInfo> = {};
for (const line of COUNTRY_TABLE.split('\n').map(l => l.trim()).filter(Boolean)) {
  const [country, cities, suffix] = line.split('|');
  COUNTRIES[country] = { cities: cities.split(',').map(c => c.trim()), suffix };
}

/** For airports in countries the table above does not list: a city in the same region. */
const REGION_FALLBACK: Record<string, [string, string]> = {
  north_america: ['Chicago', 'United States'], latin_america: ['Panama City', 'Panama'], south_america: ['Bogotá', 'Colombia'],
  uk_ireland: ['London', 'United Kingdom'], europe_west: ['Frankfurt', 'Germany'], europe_south: ['Madrid', 'Spain'],
  nordics: ['Oslo', 'Norway'], europe_east: ['Warsaw', 'Poland'], russia_cis: ['Moscow', 'Russia'], central_asia: ['Almaty', 'Kazakhstan'],
  middle_east: ['Dubai', 'United Arab Emirates'], africa_north: ['Cairo', 'Egypt'], africa_sub: ['Nairobi', 'Kenya'],
  south_asia: ['Mumbai', 'India'], china: ['Shanghai', 'China'], northeast_asia: ['Tokyo', 'Japan'], southeast_asia: ['Singapore', 'Singapore'],
  oceania: ['Sydney', 'Australia']
};

type Role = 'shipper' | 'consignee';
// [noun used in the name, what kind of company that is]
const KINDS: Record<string, Record<Role, Array<[string, string]>>> = {
  general_freight: {
    shipper: [['Freight Forwarding', 'Freight Forwarder'], ['Cargo Services', 'Logistics Provider'], ['Export Consolidators', 'Export Consolidator']],
    consignee: [['Distribution', 'Distribution Center'], ['Trading', 'Importer'], ['Logistics Hub', '3PL Provider']]
  },
  pharmaceuticals: {
    shipper: [['Pharma', 'Pharmaceutical Manufacturer'], ['Biosciences', 'Biotech Company'], ['Laboratories', 'Pharmaceutical Lab']],
    consignee: [['Medical Supply', 'Medical Distributor'], ['Pharma Distribution', 'Pharma Importer'], ['Healthcare Logistics', 'Healthcare Provider']]
  },
  seafood: {
    shipper: [['Seafoods', 'Seafood Exporter'], ['Fisheries', 'Fishing Company'], ['Aquaculture', 'Fish Farm'], ['Fish Processing', 'Fish Processor']],
    consignee: [['Fresh Foods', 'Food Importer'], ['Seafood Wholesale', 'Seafood Wholesaler'], ['Fish Market Supply', 'Food Distributor']]
  },
  electronics: {
    shipper: [['Electronics', 'Electronics Manufacturer'], ['Microsystems', 'Chip Manufacturer'], ['Components', 'Component Maker']],
    consignee: [['Tech Distribution', 'IT Distributor'], ['Electronics Retail', 'Electronics Retailer'], ['Systems Integration', 'Tech Distributor']]
  },
  industrial_machinery: {
    shipper: [['Machinery Works', 'Machine Builder'], ['Engineering', 'Equipment Maker'], ['Industrial Equipment', 'Industrial Manufacturer']],
    consignee: [['Industrial Supply', 'Industrial Importer'], ['Equipment Dealers', 'Equipment Dealer'], ['Plant Services', 'Manufacturing Plant']]
  },
  automotive: {
    shipper: [['Auto Components', 'OEM Supplier'], ['Drivetrain Systems', 'Parts Manufacturer'], ['Automotive Parts', 'Component Maker']],
    consignee: [['Assembly Plant', 'Assembly Plant'], ['Motors', 'Vehicle Manufacturer'], ['Auto Distribution', 'Parts Distributor']]
  },
  textiles: {
    shipper: [['Textiles', 'Textile Manufacturer'], ['Garments', 'Garment Factory'], ['Apparel Mills', 'Apparel Maker']],
    consignee: [['Fashion Retail', 'Fashion Retailer'], ['Apparel Group', 'Clothing Chain'], ['Home Textiles', 'Retailer']]
  },
  dangerous_goods: {
    shipper: [['Chemicals', 'Chemical Manufacturer'], ['Specialty Chemicals', 'Chemical Company'], ['Coatings', 'Industrial Manufacturer']],
    consignee: [['Chemical Distribution', 'Chemical Distributor'], ['Industrial Supply', 'Industrial User'], ['Laboratory Supply', 'Laboratory']]
  },
  live_animals: {
    shipper: [['Livestock', 'Livestock Exporter'], ['Breeding Farms', 'Breeding Operation'], ['Animal Exports', 'Animal Exporter']],
    consignee: [['Agricultural Imports', 'Livestock Importer'], ['Farms', 'Agricultural Enterprise'], ['Animal Park', 'Zoological Park']]
  },
  ecommerce: {
    shipper: [['Parcel Services', 'Parcel Consolidator'], ['Express Logistics', 'Express Carrier'], ['Fulfillment', 'E-Commerce Logistics']],
    consignee: [['Fulfillment Center', 'E-Commerce Fulfillment'], ['Parcel Hub', 'Distribution Hub'], ['Retail Logistics', 'Postal Operator']]
  }
};

// Plain descriptive stems. Nothing here is meant to read as a real brand.
const STEMS = ['Prime', 'Global', 'United', 'Allied', 'Premier', 'Apex', 'Central', 'Coastal', 'Inland', 'Summit', 'Harbour', 'Frontier'];

/** What a hub airport calls its city, when that differs from the hub's name. */
const HUB_CITY: Record<string, string> = {
  KJFK: 'New York', KORD: 'Chicago', KPWM: 'Portland', KDFW: 'Dallas', OMDW: 'Dubai', RKSI: 'Seoul',
  RJAA: 'Tokyo', ZSPD: 'Shanghai', EHAM: 'Amsterdam'
};

// The curated tables write these countries short, so made-up companies do too.
const DISPLAY_COUNTRY: Record<string, string> = { 'United States': 'USA', 'United Arab Emirates': 'UAE', 'United Kingdom': 'UK' };

/** A city for a company near this airport: the airport's own city often, else one from its country (or region). */
export const pickCity = (place: Place, rng: Rng): { city: string; country: string; suffix: string } => {
  const known = place.country && COUNTRIES[place.country];
  const [fallbackCity, fallbackCountry] = REGION_FALLBACK[place.region] || ['Frankfurt', 'Germany'];
  const country = known ? place.country! : fallbackCountry;
  const info = COUNTRIES[country];

  // Companies cluster around the airport's own city
  const hubCity = place.hub ? (HUB_CITY[place.icao] || place.hub) : null;
  const city = known && hubCity && info.cities.includes(hubCity) && rng.chance(0.6)
    ? hubCity
    : (known ? rng.pick(info.cities) : fallbackCity);
  return { city, country: DISPLAY_COUNTRY[country] || country, suffix: info.suffix };
};

/** A fictional company in the country of this airport (or at least its region). */
export const generateRegionalCompany = (
  category: string,
  role: Role,
  place: Place,
  used: string[],
  rng: Rng
): Company => {
  const { city, country, suffix } = pickCity(place, rng);
  const kinds = (KINDS[category] || KINDS.general_freight)[role];

  let name = '';
  let type = '';
  for (let attempt = 0; attempt < 8; attempt++) {
    const [noun, kind] = rng.pick(kinds);
    const stem = rng.chance(0.55) ? city : rng.pick(STEMS);
    name = `${stem} ${noun} ${suffix}`;
    type = kind;
    if (!used.includes(name)) break;
  }
  return { name, city, country, type };
};
