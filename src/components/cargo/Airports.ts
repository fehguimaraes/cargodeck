// Airport codes: ICAO (four letters, what SimBrief and the app use) to IATA (three letters, what
// the NOTOC prints for stations).
//
// RELIABILITY: written from memory for the airports the app knows. Check before relying on it.
// An airport that is not here prints its ICAO code, so nothing is ever made up.

export const ICAO_TO_IATA_AIRPORT: Record<string, string> = {
  CYHZ: 'YHZ', CYQX: 'YQX', CYSJ: 'YSJ', CYVR: 'YVR', CYYT: 'YYT', EBLG: 'LGG', EDDF: 'FRA', EDDK: 'CGN',
  EDDP: 'LEJ', EGCC: 'MAN', EGLL: 'LHR', EHAM: 'AMS', EIDW: 'DUB', ELLX: 'LUX', ENBR: 'BGO', ENGM: 'OSL',
  ENKR: 'KKN', ENTC: 'TOS', FAOR: 'JNB', HKJK: 'NBO', KATL: 'ATL', KBOS: 'BOS', KCVG: 'CVG', KDFW: 'DFW',
  KEWR: 'EWR', KIAH: 'IAH', KJFK: 'JFK', KLAX: 'LAX', KMEM: 'MEM', KMIA: 'MIA', KORD: 'ORD', KPHX: 'PHX',
  KPWM: 'PWM', KSDF: 'SDF', KSEA: 'SEA', KSFO: 'SFO', LFPG: 'CDG', LTFM: 'IST', MMGL: 'GDL', MMMX: 'MEX',
  OMDB: 'DXB', OMDW: 'DWC', OTHH: 'DOH', PANC: 'ANC', RCTP: 'TPE', RJAA: 'NRT', RKSI: 'ICN', SBGR: 'GRU',
  SCCI: 'PUQ', SCEL: 'SCL', SCTE: 'PMC', SKBO: 'BOG', UHPP: 'PKC', UHWW: 'VVO', VABB: 'BOM', VGHS: 'DAC',
  VHHH: 'HKG', VOMM: 'MAA', VTBS: 'BKK', WSSS: 'SIN', YSSY: 'SYD', ZGGG: 'CAN', ZGSZ: 'SZX', ZSAM: 'XMN',
  ZSPD: 'PVG', ZBAA: 'PEK'
};

/** The IATA code of an airport, or the ICAO code (upper case) when it is not in the table. */
export const iataOf = (icao: unknown): string => {
  const code = String(icao || '').trim().toUpperCase();
  return ICAO_TO_IATA_AIRPORT[code] || code;
};
