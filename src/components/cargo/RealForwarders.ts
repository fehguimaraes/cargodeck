// Real freight forwarders, consolidators and carriers, by country.
//
// On a real air waybill the shipper and consignee are usually forwarders (or an integrator, or a
// postal operator for parcels), with the goods inside as consolidation. So this is one list of
// forwarders per country instead of one list per commodity. SIMULATION ONLY: names, no logos, no
// claim that the company handled any shipment.
//
// This file is data meant for review. Changing it changes what a seed generates (bump DATA_VERSION).

import type { Place } from './RouteProfiles';

export interface RealCompany { name: string; type: string; /** only for these categories (everyone else: all) */ only?: string[] }

const FORWARDER = 'Freight Forwarder';
const EXPRESS = 'Express Carrier';
const POSTAL = 'Postal Operator';

// ---------------------------------------------------------------------------------------------
// Networks that operate in many countries. They apply to a region, to named countries, or both.
// ---------------------------------------------------------------------------------------------
const EUROPE = ['europe_west', 'europe_south', 'europe_east', 'uk_ireland', 'nordics'];
const ASIA = ['china', 'northeast_asia', 'southeast_asia', 'south_asia'];
const AMERICAS = ['north_america', 'latin_america', 'south_america'];
// Everywhere except where Western forwarders have pulled out
const WORLD = [...EUROPE, ...ASIA, ...AMERICAS, 'central_asia', 'middle_east', 'africa_north', 'africa_sub', 'oceania'];

interface Network { name: string; regions: string[]; countries?: string[] }

const NETWORKS: Network[] = [
  { name: 'Kuehne+Nagel', regions: WORLD },
  { name: 'DSV', regions: WORLD },
  { name: 'DHL Global Forwarding', regions: WORLD },
  { name: 'CEVA Logistics', regions: WORLD },
  { name: 'Maersk', regions: WORLD },
  // DB Schenker is being folded into DSV (2025): kept because it is still the name pilots know.
  { name: 'DB Schenker', regions: [...EUROPE, ...ASIA, ...AMERICAS, 'middle_east', 'oceania'], countries: ['South Africa'] },
  { name: 'GEODIS', regions: [...EUROPE, ...ASIA, ...AMERICAS, 'middle_east', 'africa_north', 'africa_sub', 'oceania'] },
  { name: 'Expeditors', regions: [...AMERICAS, ...EUROPE, ...ASIA, 'middle_east', 'oceania'], countries: ['South Africa'] },
  { name: 'Hellmann Worldwide Logistics', regions: [...EUROPE, 'north_america', 'china', 'northeast_asia', 'southeast_asia', 'south_asia', 'middle_east', 'oceania'], countries: ['South Africa', 'Mexico', 'Brazil', 'Chile', 'Colombia'] },
  { name: 'Dachser', regions: [...EUROPE, 'north_america', 'china', 'southeast_asia', 'south_asia'] },
  { name: 'Rhenus Logistics', regions: [...EUROPE, 'north_america', 'china', 'southeast_asia', 'south_asia'] },
  { name: 'UPS Supply Chain Solutions', regions: [...AMERICAS, ...EUROPE, ...ASIA, 'middle_east', 'oceania'], countries: ['South Africa'] },
  { name: 'AIT Worldwide Logistics', regions: ['north_america', 'europe_west', 'uk_ireland', 'china', 'northeast_asia', 'southeast_asia', 'south_asia', 'oceania'] },
  { name: 'Yusen Logistics', regions: ['northeast_asia', 'china', 'southeast_asia', 'south_asia', 'north_america', 'europe_west', 'uk_ireland', 'oceania'], countries: ['Mexico', 'Brazil', 'United Arab Emirates', 'Poland', 'Czechia', 'Hungary'] },
  { name: 'Kintetsu World Express', regions: ['northeast_asia', 'china', 'southeast_asia', 'south_asia', 'north_america', 'europe_west', 'uk_ireland', 'oceania'], countries: ['United Arab Emirates', 'Poland', 'Czechia'] },
  { name: 'Nippon Express', regions: ['northeast_asia', 'china', 'southeast_asia', 'south_asia', 'north_america', 'europe_west', 'uk_ireland', 'oceania'], countries: ['United Arab Emirates', 'Mexico', 'Brazil', 'Poland', 'Czechia', 'Hungary'] },
  { name: 'Agility Logistics', regions: ['middle_east', 'africa_north', 'south_asia', 'china', 'southeast_asia'], countries: ['South Africa', 'Kenya', 'Nigeria', 'Ghana'] },
  { name: 'Aramex', regions: ['middle_east', 'africa_north', 'south_asia', 'southeast_asia', 'uk_ireland', 'europe_west', 'north_america', 'oceania', 'china'], countries: ['South Africa', 'Kenya', 'Nigeria', 'Hong Kong', 'Japan'] },
  { name: 'Toll Group', regions: ['oceania', 'southeast_asia', 'china', 'south_asia'], countries: ['Japan', 'Hong Kong'] },
  { name: 'Mainfreight', regions: ['oceania', 'north_america', 'uk_ireland', 'europe_west'], countries: ['China', 'Hong Kong', 'Singapore'] },
  { name: 'Bring', regions: ['nordics'] }
];

// Africa Global Logistics (formerly Bolloré Africa Logistics) operates across these countries.
const AGL_COUNTRIES = ['Kenya', 'Nigeria', 'Ghana', 'Tanzania', 'Uganda', 'Rwanda', 'Mozambique', 'Angola', 'Senegal', 'Ivory Coast', 'Cameroon', 'Gabon', 'Madagascar', 'DR Congo', 'Zambia', 'Ethiopia', 'Togo', 'Benin', 'Guinea', 'Mali', 'Burkina Faso', 'Niger', 'Congo'];

// ---------------------------------------------------------------------------------------------
// By country. "Country|f:Name;x:Name;p:Name"
//   f = forwarder, consolidator or logistics group (any commodity)
//   x = express carrier / e-commerce logistics (parcels only)
//   p = postal operator (parcels only)
// ---------------------------------------------------------------------------------------------
const COUNTRY_TABLE = `
United States|f:BDP International;f:C.H. Robinson;f:Crane Worldwide Logistics;f:Forward Air;f:Janel Group;f:Radiant Logistics;f:Pilot Freight Services;f:Allstates WorldCargo;f:FedEx Logistics;x:Amazon Logistics;p:USPS
Canada|f:Manitoulin Global Forwarding;x:Purolator;p:Canada Post
Mexico|x:Estafeta;x:Paquetexpress;p:Correos de México
Brazil|x:Total Express;x:Loggi;p:Correios
Argentina|x:OCA;x:Andreani;p:Correo Argentino
Chile|f:Agunsa;x:Starken;p:Correos de Chile
Colombia|x:Servientrega;x:Coordinadora;x:Deprisa
Peru|f:Ransa;x:Olva Courier
United Kingdom|f:GXO Logistics;x:Evri;p:Royal Mail
Ireland|f:Doyle Shipping Group;p:An Post
Germany|f:Fiege Logistik;x:Hermes Germany;x:DPD Deutschland;p:Deutsche Post
France|f:Heppner;f:ID Logistics;x:Chronopost;p:La Poste (Colissimo)
Netherlands|f:Ewals Cargo Care;p:PostNL
Belgium|f:Ziegler Group;f:Logwin;p:bpost
Luxembourg|f:Logwin
Switzerland|f:Planzer;p:Swiss Post
Austria|f:Gebrüder Weiss;f:Quehenberger Logistics;p:Österreichische Post
Spain|f:Raminatrans;f:Logista Freight;x:Seur;p:Correos
Portugal|f:Luís Simões;f:Rangel Logistics Solutions;p:CTT
Italy|f:Fercam;f:Savino Del Bene;f:Gruber Logistics;x:BRT;p:Poste Italiane
Greece|x:ACS Courier;p:ELTA
Turkey|f:Ekol Logistics;f:Omsan Logistics;f:Borusan Lojistik;x:Yurtiçi Kargo;x:Aras Kargo
Norway|x:Posten Norge
Sweden|p:PostNord
Denmark|p:PostNord
Finland|p:Posti
Iceland|f:Eimskip;p:Pósturinn
Poland|f:Raben Group;f:Rohlig Suus Logistics;x:InPost;p:Poczta Polska
Czechia|x:Packeta;p:Česká pošta
Hungary|f:Waberer's;p:Magyar Posta
Romania|x:FAN Courier;x:Cargus;p:Poșta Română
Bulgaria|x:Speedy;x:Econt Express
Serbia|x:D Express;p:Pošta Srbije
Croatia|p:Hrvatska pošta
Ukraine|x:Nova Poshta;x:Meest;p:Ukrposhta
Belarus|p:Belpochta
Estonia|p:Omniva
Russia|f:FESCO;f:Delovye Linii;f:PEK;x:CDEK;p:Pochta Rossii
Kazakhstan|f:KTZ Express;p:Kazpost
Georgia|p:Georgian Post
United Arab Emirates|f:GAC;f:Al Futtaim Logistics;p:Emirates Post
Saudi Arabia|f:SAL Saudi Logistics Services;x:SMSA Express;x:Naqel Express;x:Zajil Express;p:Saudi Post
Qatar|f:GWC;f:Milaha;p:Qatar Post
Oman|f:GAC;p:Oman Post
Israel|p:Israel Post
Egypt|p:Egypt Post
Morocco|p:Barid Al-Maghrib
South Africa|f:Imperial Logistics;f:Bidvest International Logistics;x:The Courier Guy
Kenya|f:Freight In Time;p:Posta Kenya
Nigeria|f:Sifax Group;x:GIG Logistics;p:NIPOST
Ghana|p:Ghana Post
Ethiopia|f:Ethiopian Shipping & Logistics
India|f:Allcargo Logistics;f:Gati-KWE;f:Mahindra Logistics;x:Blue Dart;x:Delhivery;x:Ecom Express;p:India Post
Pakistan|x:TCS;x:Leopards Courier;p:Pakistan Post
Bangladesh|x:Sundarban Courier;x:SA Paribahan
Sri Lanka|f:Expolanka (EFL);f:Aitken Spence Cargo;p:Sri Lanka Post
China|f:Sinotrans;f:Hecny Group;f:Kerry Logistics;x:SF Express;x:JD Logistics;x:Cainiao;x:YTO Express;x:ZTO Express;p:China Post (EMS)
Hong Kong|f:Kerry Logistics;f:Hecny Group;f:Dimerco;x:SF Express;p:Hongkong Post
Taiwan|f:Dimerco;f:Evergreen Logistics;f:Kerry TJ Logistics;p:Chunghwa Post
Japan|f:Hankyu Hanshin Express;x:Yamato Transport;x:Sagawa Express;p:Japan Post
South Korea|f:Pantos Logistics;f:Hyundai Glovis;f:Lotte Global Logistics;x:CJ Logistics;x:Hanjin Transportation;p:Korea Post
Singapore|x:Ninja Van;p:SingPost
Thailand|f:SCG Logistics;x:Kerry Express;x:Flash Express;p:Thailand Post
Vietnam|f:Gemadept;x:Viettel Post;x:Giao Hàng Nhanh;p:Vietnam Post
Malaysia|x:GDEX;x:J&T Express;p:Pos Malaysia
Indonesia|f:Samudera Indonesia;x:J&T Express;x:SiCepat;x:JNE;p:Pos Indonesia
Philippines|x:LBC Express;x:JRS Express;x:2GO;p:PHLPost
Australia|f:Team Global Express;x:StarTrack;p:Australia Post
New Zealand|f:Freightways;p:NZ Post
`;

const BY_COUNTRY: Record<string, RealCompany[]> = {};
const TYPE_OF: Record<string, string> = { f: FORWARDER, x: EXPRESS, p: POSTAL };
for (const line of COUNTRY_TABLE.split('\n').map(l => l.trim()).filter(Boolean)) {
  const [country, list] = line.split('|');
  BY_COUNTRY[country] = list.split(';').map(entry => {
    const [kind, ...name] = entry.split(':');
    return { name: name.join(':'), type: TYPE_OF[kind], ...(kind === 'f' ? {} : { only: ['ecommerce'] }) };
  });
}

/** Names listed for this country, whatever their category (for tests and review). */
export const realCompanyCountries = () => Object.keys(BY_COUNTRY);

/**
 * Real companies that could be the shipper or consignee at this airport for this category:
 * the global networks present there, plus the ones from that country.
 */
export const realCompaniesFor = (place: Place, category: string): RealCompany[] => {
  if (!place.known) return [];
  const fromNetworks: RealCompany[] = NETWORKS
    .filter(n => n.regions.includes(place.region) || (place.country !== null && n.countries?.includes(place.country)))
    .map(n => ({ name: n.name, type: FORWARDER }));
  if (place.country && AGL_COUNTRIES.includes(place.country)) fromNetworks.push({ name: 'Africa Global Logistics', type: FORWARDER });

  const local = place.country ? BY_COUNTRY[place.country] || [] : [];
  const all = [...fromNetworks, ...local.filter(c => !fromNetworks.some(n => n.name === c.name))];
  return all.filter(c => !c.only || c.only.includes(category));
};
