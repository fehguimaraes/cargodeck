// The Cargo Manifest and the NOTOC as plain text: 80 columns, ASCII only, upper case, like
// something printed by a legacy system. The screen preview, the printout, the clipboard and the
// .txt download all use these exact strings, so what is shown is what is copied.

import { getAircraftConfig, convertWeight } from './AircraftData';
import { positionRow } from './Adjacency';
import { documentDate, formatDuration, epochToDate } from './FlightFormat';
import { partLabel } from './ShipmentInfo';
import { shcFor, impFor, dgImp, piecesOf } from './SpecialHandling';
import { iataOf } from './Airports';
import { buildLoadsheet } from './Loadsheet';
import { formatRange } from './Temperature';
import { LMC_WEIGHT_LIMIT, LMC_CG_LIMIT } from './Lmc';
import type { Lmc } from './Lmc';
import { formatClock } from './Loading';
import { WIDTH, ascii, left, right, rule, split, wrap, list, dayCode, zuluTime } from './TextFormat';

export type TextUnit = 'KG' | 'LBS';

export interface TextDocumentInput {
  flightData: any;
  cargoData: any;
  manifestNumber?: string | null;
  unit?: string;
  now?: Date;
  /** where the load is in its stages (PLANNING, LOADING PLAN ISSUED, LOADING, LOADING COMPLETE) */
  status?: string;
  /** the LMC, when there is one: the manifest and the NOTOC point to it */
  lmc?: Lmc | null;
  /** print the packing instruction on the dangerous goods lines (off by default) */
  showPi?: boolean;
  /** the edition of the Loadsheet once the loading plan is issued, and what the last revision changed */
  loadsheetEdition?: { edition: number; revised: string[] } | null;
}

const unitOf = (unit?: string): TextUnit => (String(unit || 'KG').toUpperCase() === 'LBS' ? 'LBS' : 'KG');
const weightIn = (kg: number, unit: TextUnit) => Math.round(unit === 'LBS' ? convertWeight(kg, 'KG', 'LBS') : kg);
const SECTION_ORDER = ['mainDeck', 'forwardHold', 'aftHold', 'bulk'];

const flightLine = (flightData: any, now: Date): string[] => {
  const departure = epochToDate(flightData.departure_time);
  const day = departure ? dayCode(departure) : dayCode(now);
  const parts = [
    `FLT ${flightData.flight_number || 'N/A'}`, day,
    `${flightData.origin || '????'} -> ${flightData.destination || '????'}`,
    flightData.aircraft_type || '', flightData.registration || 'REG N/A'
  ].filter(Boolean);
  const times = [
    departure ? `STD ${zuluTime(departure)}` : 'STD N/A',
    flightData.flight_time ? `EET ${formatDuration(flightData.flight_time)}` : 'EET N/A'
  ];
  return [...wrap(parts.join('  ')), times.join('  ')].map(ascii);
};

/** Content text of a ULD row: description plus "(2/4)" when the shipment spans several ULDs. */
const CONTENT_WIDTH = 33;
const contentOf = (uld: any) => {
  const part = partLabel(uld) ? ` (${partLabel(uld)})` : '';
  return `${ascii(uld.cargo_description || '').slice(0, CONTENT_WIDTH - part.length)}${part}`;
};

/** Empty positions of a section, hold rows being a pallet position or a pair of container positions. */
const emptyPositions = (section: any, ulds: any[]): string[] => {
  const taken = new Set(ulds.map(u => u.position));
  if (!section.rowLayout) return section.positions.filter(p => !taken.has(p));
  const rows: string[] = [];
  for (const row of [...new Set<string>(section.positions.map(positionRow))]) {
    const used = ['P', 'L', 'R'].filter(k => taken.has(`${row}${k}`));
    if (used.length === 0) rows.push(`${row}(P OR L/R)`);
    else if (!used.includes('P') && used.length === 1) rows.push(`${row}${used[0] === 'L' ? 'R' : 'L'}`);
  }
  return rows;
};

export const renderManifest = ({ flightData, cargoData, manifestNumber, unit: unitRaw, now = new Date(), status, lmc }: TextDocumentInput): string => {
  const unit = unitOf(unitRaw);
  const config = getAircraftConfig(flightData.aircraft_type);
  const ulds: any[] = cargoData.ulds || [];
  const w = (kg: number) => String(weightIn(kg, unit));
  const out: string[] = [];

  out.push(split('CARGODECK - CARGO MANIFEST', manifestNumber || ''));
  out.push('SIMULATION DOCUMENT - NOT FOR REAL OPERATIONS');
  out.push(rule('', '='));
  out.push(...flightLine(flightData, now));
  out.push(`UNITS ${unit}${cargoData.seed ? `  SEED ${cargoData.seed}` : ''}  PREPARED BY: CARGODECK (SIMULATION)`);
  out.push(`ISSUED ${dayCode(now)} ${zuluTime(now)}`);
  if (status) out.push(`STATUS ${ascii(status)}`);
  if (lmc) out.push(`LMC ISSUED: ${lmc.changes.length} CHANGE(S) AFTER THE PLAN. SEE LMC.`);
  out.push(rule('', '='));

  // Shipment index, in order of first appearance on the loading list
  const ordered: any[] = [];
  const sections = SECTION_ORDER.filter(k => config.sections[k]);
  for (const key of sections) {
    const section = config.sections[key];
    const inSection = ulds.filter(u => u.section === key)
      .sort((a, b) => section.positions.indexOf(a.position) - section.positions.indexOf(b.position));
    ordered.push({ key, section, ulds: inSection });
  }
  const shipments: string[] = [];
  for (const group of ordered) for (const u of group.ulds) if (u.awb_number && !shipments.includes(u.awb_number)) shipments.push(u.awb_number);
  const shpOf = (awb: string) => `S${String(shipments.indexOf(awb) + 1).padStart(2, '0')}`;

  out.push(`${left('POS', 4)} ${left('ULD', 10)} ${right(unit, 6)} ${left('SHP', 3)} ${left('CONTENT', CONTENT_WIDTH)} SHC`);
  for (const { key, section, ulds: inSection } of ordered) {
    out.push(rule(section.name));
    for (const u of inSection) {
      out.push(`${left(u.position, 4)} ${left(uldOf(u), 10)} ${right(w(u.weight), 6)} ${left(u.awb_number ? shpOf(u.awb_number) : '', 3)} ${left(contentOf(u), CONTENT_WIDTH)} ${fit21(shcFor(u).join(' '))}`.trimEnd());
    }
    const empty = emptyPositions(section, inSection);
    if (empty.length > 0) out.push(...list('EMPTY:', empty));
    const sectionTotal = inSection.reduce((s, u) => s + u.weight, 0);
    out.push(split(`${ascii(section.name)} TOTAL ${w(sectionTotal)} ${unit}`, `LIMIT ${w(section.maxWeight)} ${unit}`));
  }

  // Totals
  const total = ulds.reduce((s, u) => s + u.weight, 0);
  const tare = ulds.reduce((s, u) => s + (u.tare_weight || 0), 0);
  out.push(rule('', '='));
  out.push('TOTALS');
  out.push(`  CARGO ................... ${right(w(total), 7)} ${unit}`);
  out.push(`  ULD TARE ................ ${right(w(tare), 7)} ${unit}`);
  out.push(`  ULD COUNT ............... ${right(String(ulds.length), 7)}`);
  out.push(`  MAX PAYLOAD ............. ${right(w(cargoData.aircraftMaxPayload || config.maxPayload), 7)} ${unit}  (${cargoData.payloadUtilization}%)`);
  if (cargoData.volumeCapacity) {
    out.push(`  VOLUME .................. ${right(`${cargoData.volumeUsed}/${cargoData.volumeCapacity}`, 13)} M3  (${cargoData.volumeUtilization}%)`);
    out.push(`  AVERAGE DENSITY ......... ${right(String(cargoData.averageDensity), 7)} KG/M3`);
  }
  if (cargoData.cgPosition !== undefined) {
    const range = cargoData.cgRange ? `  LIMITS ${cargoData.cgRange.forward}-${cargoData.cgRange.aft}` : '';
    out.push(`  ZFW CG .................. ${right(String(cargoData.cgPosition), 7)} PCT MAC${range}`);
    if (cargoData.cgSource) out.push(...wrap(`CG SOURCE: ${cargoData.cgSource}.`, '  ', '  '));
  }
  out.push(`  PAYLOAD FOR SIMBRIEF .... ${right(w(total), 7)} ${unit}`);
  if (cargoData.targetWeight && cargoData.targetReached === false) {
    out.push(`  NOTE: TARGET ${w(cargoData.targetWeight)} ${unit} NOT REACHED (POSITIONS OR SECTION LIMITS FULL).`);
  }

  // Air waybills
  out.push(rule('AWB LIST'));
  for (const awb of shipments) {
    const parts = ulds.filter(u => u.awb_number === awb);
    const first = parts[0];
    out.push(`${shpOf(awb)} ${left(awb, 13)} ${right(String(parts.length), 2)} ULD ${right(w(parts.reduce((s, u) => s + u.weight, 0)), 7)} ${unit}`);
    const fmt = (c: any) => [c?.name, c?.city, c?.country].filter(Boolean).join(', ');
    out.push(...wrap(fmt(first.shipper), '    SHPR ', '         '));
    out.push(...wrap(fmt(first.consignee), '    CNEE ', '         '));
  }

  // Special instructions
  out.push(rule('SPECIAL INSTRUCTIONS'));
  let n = 0;
  const instruction = (text: string) => out.push(...wrap(text, `${++n}. `));
  const temp = ulds.filter(u => u.temp_requirement);
  for (const u of temp) {
    instruction(`${u.position} ${u.uld_id} KEEP ${u.temp_requirement}${u.active_cooling ? ' - ACTIVE COOLING UNIT, CHECK POWER' : ''}${u.temp_advisory ? ` - ${u.temp_advisory}` : ''}`);
  }
  const live = ulds.filter(u => u.category === 'live_animals');
  for (const u of live) instruction(`${u.position} ${u.uld_id} LIVE ANIMALS (AVI) - ${u.cargo_description}. KEEP ACCESSIBLE AND VENTILATED.`);
  if (cargoData.scenarioNote) instruction(cargoData.scenarioNote);
  for (const remark of cargoData.remarks || []) instruction(remark);
  if (n === 0) out.push('NONE');

  out.push(rule('', '='));
  out.push('LOADING SUPERVISOR: ______________________  DATE/TIME: ______________');
  out.push(...wrap('SIMULATION DOCUMENT. CARGO DETAILS ARE FICTIONAL. ANY REAL COMPANY NAMES ARE USED FOR REALISM ONLY, WITH NO AFFILIATION.'));
  out.push('*** END OF MANIFEST ***');
  return out.join('\n') + '\n';
};

const fit21 = (text: string) => ascii(text).slice(0, 80 - 4 - 10 - 6 - 3 - CONTENT_WIDTH - 5);

const DECK_NAME: Record<string, string> = { mainDeck: 'MAIN DECK', forwardHold: 'FWD LOWER', aftHold: 'AFT LOWER', bulk: 'BULK' };

/** The ULDs sorted forward to aft: main deck, lower forward, lower aft, bulk. */
const forwardToAft = (ulds: any[], config: any): any[] => {
  const rank = (u: any) => {
    const section = config.sections?.[u.section];
    const at = section ? section.positions.indexOf(u.position) : 0;
    return SECTION_ORDER.indexOf(u.section) * 1000 + (at < 0 ? 999 : at);
  };
  return [...ulds].sort((a, b) => rank(a) - rank(b));
};

const dateCode = (date: Date) => dayCode(date).slice(0, 5);
const isBulk = (u: any) => u.section === 'bulk';
const uldOf = (u: any) => (isBulk(u) ? '-' : u.uld_id);
const posOf = (u: any) => (isBulk(u) ? 'BULK' : u.position);

/** "+2°C to +8°C" becomes "+2/+8C". */
const tempShort = (range: string) => {
  const nums = String(range || '').match(/[+-]?\d+/g);
  return nums ? `${nums.join('/')}C` : '';
};

const NOTOC_FLAGS = { showPi: false };

export const renderNotoc = ({ flightData, cargoData, manifestNumber, unit: unitRaw, now = new Date(), status, lmc, showPi = NOTOC_FLAGS.showPi }: TextDocumentInput): string => {
  const config = getAircraftConfig(flightData.aircraft_type);
  const unit = unitOf(unitRaw);
  const ulds: any[] = forwardToAft(cargoData.ulds || [], config);
  const departure = epochToDate(flightData.departure_time);
  const stn = iataOf(flightData.destination) || '???';
  const out: string[] = [];

  // Header
  out.push(split('CARGODECK NOTOC - SIMULATION ONLY, NOT FOR REAL OPERATIONS', manifestNumber || ''));
  out.push(split('NOTIFICATION TO CAPTAIN', 'PAGE 1/1'));
  const flt = `FLT ${flightData.flight_number || 'N/A'}/${dateCode(departure || now)}  ${iataOf(flightData.origin) || '???'}-${stn}  ${flightData.aircraft_type || ''} ${flightData.registration || ''}`.trimEnd();
  out.push(split(flt, `STATION OF LOADING  ${iataOf(flightData.origin) || '???'}`));
  out.push(split(`ISSUED ${dateCode(now)} ${zuluTime(now)}`, `STATUS ${/complete/i.test(status || '') ? 'FINAL' : 'PRELIM'}`));
  if (lmc?.notocRevision) out.push('REVISED NOTOC - CHANGES AFTER THE PLAN. SEE LMC.');
  out.push(rule('', '='));

  // Dangerous goods
  out.push('DANGEROUS GOODS');
  const rows = ulds.flatMap(u => (u.dg_items || []).filter((l: any) => l.notoc).map((line: any) => ({ u, line })));
  const legacy = rows.length === 0 && (cargoData.notocItems || []).length > 0;
  if (rows.length === 0 && !legacy) {
    out.push('NIL');
  } else {
    out.push(`${left('STN', 3)} ${left('AWB', 13)} ${left('PROPER SHIPPING NAME', 20)} ${left('CL', 5)} ${left('UN NO', 5)} ${right('PCS', 4)} ${left('NET QTY', 9)} ${left('IMP', 3)} CAO ERG`);
    out.push('    ULD / POS');
    if (legacy) {
      // a load saved by an older version: only what it kept
      for (const item of cargoData.notocItems) {
        out.push(`${left(stn, 3)} ${left(item.awb_number || '-', 13)} ${left(item.proper_shipping_name, 20)} ${left(item.class, 5)} ${left(String(item.un_number || '').replace(/^UN/, ''), 5)} ${right('-', 4)} ${left(item.net_weight, 9)} ${left('-', 3)} ${item.cao ? ' Y ' : ' N '} ${item.erg || '-'}`.trimEnd());
        out.push(`    ${item.uld_id} / ${item.position || '?'} ${ascii(item.section_name || '').toUpperCase()}`);
      }
    }
    for (const { u, line } of rows) {
      const name = wrap(line.psn, '', '', 20);
      const cls = `${line.hazClass}${line.subRisk?.length ? `(${line.subRisk.join(',')})` : ''}`;
      out.push(`${left(stn, 3)} ${left(u.awb_number || '-', 13)} ${left(name[0], 20)} ${left(cls, 5)} ${left(String(line.un).replace(/^UN/, ''), 5)} ${right(String(line.packages), 4)} ${left(`${line.totalNet} ${String(line.unit).toUpperCase()}`, 9)} ${left(dgImp(line), 3)} ${line.cao ? ' Y ' : ' N '} ${line.erg}`.trimEnd());
      name.slice(1).forEach(more => out.push(`${' '.repeat(18)}${more}`));
      out.push(`    ${uldOf(u)} / ${posOf(u)} ${DECK_NAME[u.section] || ''}${showPi ? `  PI ${line.pi}` : ''}`.trimEnd());
    }
  }
  out.push(rule(''));

  // Other special load
  const special = ulds.filter(u => u.category === 'live_animals' || u.temp_controlled);
  if (special.length > 0) {
    out.push('OTHER SPECIAL LOAD');
    const chilled = special.filter(u => impFor(u).includes('COL'));
    if (chilled.length > 0) {
      const groups = new Map<string, string>();
      for (const u of chilled) groups.set(impFor(u).filter(c => c === 'PES' || c === 'PIL' || c === 'PER' || c === 'COL').join(' '), tempShort(u.temp_requirement));
      const req = [...groups].map(([codes, range]) => `${codes} ${range}`.trim()).join(', ');
      const wording = (config as any).cgoTempWording;
      out.push(...wrap(`CARGO TEMP REQ: ${req} ABOARD`, '', '                '));
      if (wording) {
        const has = (key: string) => chilled.some(u => u.section === key);
        const parts = [
          has('mainDeck') ? wording.mainDeck : '',
          has('forwardHold') && has('aftHold') ? wording.bothHolds : has('forwardHold') ? wording.forwardHold : has('aftHold') ? wording.aftHold : '',
          has('bulk') ? wording.bulk : ''
        ].filter(Boolean);
        if (parts.length > 0) out.push(...wrap(parts.join(' / '), '                ', '                '));
      }
    }
    out.push(`${left('STN', 3)} ${left('AWB', 13)} ${left('CONTENTS', 20)} ${right('PCS', 4)} ${right('WEIGHT', 8)} ${left('IMP', 11)} ${left('ULD', 10)} POS`);
    for (const u of special) {
      out.push(`${left(stn, 3)} ${left(u.awb_number || '-', 13)} ${left(u.cargo_description, 20)} ${right(String(piecesOf(u)), 4)} ${right(`${weightIn(u.weight || 0, unit)} ${unit === 'LBS' ? 'LB' : 'KG'}`, 8)} ${left(impFor(u).join(' '), 11)} ${left(uldOf(u), 10)} ${posOf(u)}`.trimEnd());
    }
    out.push(rule(''));
  }

  // Supplementary information: dry ice
  const ice = ulds.map(u => ({ u, kg: (u.dg_items || []).filter((l: any) => l.un === 'UN1845').reduce((n: number, l: any) => n + l.totalNet, 0) })).filter(x => x.kg > 0);
  if (ice.length > 0) {
    out.push('SUPPLEMENTARY INFORMATION');
    const byDeck = SECTION_ORDER.map(key => ({ key, items: ice.filter(x => x.u.section === key) })).filter(g => g.items.length > 0);
    const total = ice.reduce((n, x) => n + x.kg, 0);
    const lead = `TOTAL DRY ICE ${Math.round(total)} KG: `;
    byDeck.forEach((g, i) => {
      const kg = g.items.reduce((n, x) => n + x.kg, 0);
      const places = g.items.map(x => `${posOf(x.u)} ${Math.round(x.kg)}`).join(', ');
      out.push(...wrap(`${DECK_NAME[g.key]} ${Math.round(kg)} KG (${places})`, i === 0 ? lead : ' '.repeat(lead.length), ' '.repeat(lead.length + 2)));
    });
  }

  // Footer
  out.push(rule('', '='));
  out.push(...wrap('THERE IS NO EVIDENCE THAT ANY DAMAGED OR LEAKING PACKAGES CONTAINING DANGEROUS GOODS HAVE BEEN LOADED ON THE AIRCRAFT.'));
  out.push('');
  out.push('LOADING SUPERVISOR: ______________________  DATE/TIME: ______________');
  out.push('CAPTAIN:            ______________________  DATE/TIME: ______________');
  out.push(split(cargoData.seed ? `SEED ${cargoData.seed}` : '', '*** END OF NOTOC ***'));
  return out.join('\n') + '\n';
};

/** The Loadsheet: weights against limits, then the CG at zero fuel, takeoff and landing. */
export const renderLoadsheet = ({ flightData, cargoData, manifestNumber, unit: unitRaw, now = new Date(), status, loadsheetEdition }: TextDocumentInput): string => {
  const config = getAircraftConfig(flightData.aircraft_type);
  const unit = unitOf(unitRaw);
  const ulds: any[] = cargoData.ulds || [];
  const sheet = buildLoadsheet(flightData, ulds, config);
  const departure = epochToDate(flightData.departure_time);
  const w = (kg: number) => String(weightIn(kg, unit));
  const out: string[] = [];

  out.push(split('CARGODECK LOADSHEET - SIMULATION ONLY, NOT FOR REAL OPERATIONS', manifestNumber || ''));
  out.push(split('LOADSHEET', 'PAGE 1/1'));
  const flt = `FLT ${flightData.flight_number || 'N/A'}/${dateCode(departure || now)}  ${iataOf(flightData.origin) || '???'}-${iataOf(flightData.destination) || '???'}  ${flightData.aircraft_type || ''} ${flightData.registration || ''}`.trimEnd();
  out.push(split(flt, `UNITS ${unit}`));
  const edno = loadsheetEdition && loadsheetEdition.edition > 0 ? `EDNO ${loadsheetEdition.edition}  ` : '';
  out.push(split(`ISSUED ${dateCode(now)} ${zuluTime(now)}`, `${edno}STATUS ${/complete/i.test(status || '') ? 'FINAL' : 'PRELIM'}`));
  if (loadsheetEdition && loadsheetEdition.revised.length > 0) out.push(`REVISED: ${loadsheetEdition.revised.join(', ')}`);
  out.push(rule('', '='));

  if (!sheet) {
    out.push('NO LOADSHEET: THE FLIGHT HAS NO OFP WEIGHTS. IMPORT THE PLAN FROM SIMBRIEF.');
    out.push(rule('', '='));
    out.push(split(cargoData.seed ? `SEED ${cargoData.seed}` : '', '*** END OF LOADSHEET ***'));
    return out.join('\n') + '\n';
  }

  const row = (label: string, kg: number | null, limit?: number, margin?: number) =>
    `${left(label, 28)} ${right(kg === null ? '' : w(kg), 8)} ${right(limit === undefined ? '' : w(limit), 8)} ${right(margin === undefined ? '' : w(margin), 8)}`.trimEnd();
  out.push(`${left('WEIGHTS', 28)} ${right(unit, 8)} ${right('LIMIT', 8)} ${right('MARGIN', 8)}`);
  out.push(row('OPERATING EMPTY WEIGHT', sheet.oew));
  if (sheet.occupants > 0) out.push(row('OCCUPANTS', sheet.occupants));
  out.push(row('CARGO', sheet.cargo));
  const [zfw, tow, ldw] = sheet.lines;
  out.push(row(zfw.label, zfw.kg, zfw.limit, zfw.margin));
  out.push(row('TAKEOFF FUEL', sheet.fuel.takeoff));
  out.push(row(tow.label, tow.kg, tow.limit, tow.margin));
  out.push(row('TRIP BURN', sheet.fuel.burn));
  out.push(row(ldw.label, ldw.kg, ldw.limit, ldw.margin));
  if (sheet.fuel.taxi > 0 || sheet.fuel.ramp > 0) out.push(`FUEL: RAMP ${w(sheet.fuel.ramp)}  TAXI ${w(sheet.fuel.taxi)}  TAKEOFF ${w(sheet.fuel.takeoff)}  LANDING ${w(sheet.fuel.landing)}`);

  out.push(rule('LOAD BY COMPARTMENT'));
  out.push(`${left('COMPARTMENT', 28)} ${right('ULDS', 4)} ${right(unit, 8)} ${right('LIMIT', 8)} ${right('MARGIN', 8)}`);
  sheet.compartments.forEach(c => out.push(
    `${left(c.name.toUpperCase(), 28)} ${right(String(c.ulds), 4)} ${right(w(c.kg), 8)} ${right(c.limit === undefined ? '' : w(c.limit), 8)} ${right(c.margin === undefined ? '' : w(c.margin), 8)}`.trimEnd()));
  out.push(`${left('TOTAL', 28)} ${right(String(sheet.compartments.reduce((n, c) => n + c.ulds, 0)), 4)} ${right(w(sheet.cargo), 8)}`);

  out.push(rule('CENTER OF GRAVITY'));
  const cgRow = (label: string, cg: number | null, limits?: { forward: number; aft: number }) =>
    `${left(label, 28)} ${right(cg === null ? 'N/A' : cg.toFixed(1), 8)} PCT MAC${limits ? `  LIMITS ${limits.forward.toFixed(1)}-${limits.aft.toFixed(1)}` : ''}`;
  out.push(cgRow('ZFW CG', sheet.cg.zfw, sheet.cg.zfwLimits));
  out.push(cgRow('TOW CG', sheet.cg.tow));
  out.push(cgRow('LW CG', sheet.cg.lw));
  if (sheet.cg.tow === null) out.push('TOW AND LW CG: NO MEASURED FUEL DATA FOR THIS AIRCRAFT.');
  if (!sheet.cg.measured) out.push('ZFW CG IS AN APPROXIMATION FOR THIS AIRCRAFT.');

  // RMKS: the temperature to set per compartment (one setting each, +4 C at the lowest)
  const rmks: string[] = [];
  for (const t of sheet.temps) {
    const label = t.name.toUpperCase();
    if (t.conflict) {
      const groups = new Map<string, string[]>();
      for (const d of t.dependent) groups.set(formatRange(d.range), [...(groups.get(formatRange(d.range)) || []), d.position]);
      const parts = [...groups].map(([range, positions]) => `${range} (${positions.join(' ')})`).join(' VS ');
      rmks.push(...wrap(`*** ${label}: TEMP CONFLICT ${parts}. MOVE ONE OF THEM. ***`, '', '    '));
    } else if (t.range && t.key === 'bulk') {
      rmks.push(...wrap(`${label}: HEATED ONLY, NO COOLING. CARGO NEEDS ${formatRange(t.range)}.`, '', '    '));
    } else if (t.range) {
      rmks.push(...wrap(`${label}: SET ${t.setpoint! > 0 ? '+' : ''}${t.setpoint}C (CARGO NEEDS ${formatRange(t.range)})`, '', '    '));
    }
  }
  const ownCooling = sheet.temps.reduce((n, t) => n + t.ownCooling, 0);
  if (ownCooling > 0) rmks.push(...wrap(`${ownCooling} ULD(S) CARRY THEIR OWN COOLING (ACTIVE UNIT, ICE OR INSULATED PACKAGING). NOT AFFECTED BY THE COMPARTMENT SETTING.`, '', '    '));
  if (rmks.length > 0) {
    out.push(rule('RMKS'));
    out.push(...rmks);
  }

  if (sheet.warnings.length > 0) {
    out.push(rule('', '='));
    sheet.warnings.forEach(text => out.push(`*** ${text} ***`));
  }
  out.push(rule('', '='));
  out.push('LOADING SUPERVISOR: ______________________  DATE/TIME: ______________');
  out.push('CAPTAIN:            ______________________  DATE/TIME: ______________');
  out.push(split(cargoData.seed ? `SEED ${cargoData.seed}` : '', '*** END OF LOADSHEET ***'));
  return out.join('\n') + '\n';
};

export const DOCUMENT_WIDTH = WIDTH;


/** The Last Minute Change: what changed after the loading plan was issued, and what it means. */
export const renderLmc = ({ flightData, cargoData, manifestNumber, unit: unitRaw, now = new Date(), lmc }: TextDocumentInput): string => {
  const unit = unitOf(unitRaw);
  const w = (kg: number) => String(weightIn(kg, unit));
  const signed = (kg: number) => `${kg > 0 ? '+' : kg < 0 ? '-' : ''}${Math.abs(weightIn(kg, unit))}`;
  const out: string[] = [];

  out.push(split('CARGODECK - LAST MINUTE CHANGE (LMC)', manifestNumber || ''));
  out.push('SIMULATION DOCUMENT - NOT FOR REAL OPERATIONS');
  out.push(rule('', '='));
  out.push(...flightLine(flightData, now));
  out.push(`UNITS ${unit}${cargoData?.seed ? `  SEED ${cargoData.seed}` : ''}`);
  out.push(`ISSUED ${dayCode(now)} ${zuluTime(now)}`);
  out.push(rule('', '='));

  if (!lmc) {
    out.push('NO CHANGES AFTER THE LOADING PLAN WAS ISSUED.');
    out.push('*** END OF LMC ***');
    return out.join('\n') + '\n';
  }

  out.push(rule('CHANGES'));
  out.push(`${left('NO', 2)} ${left('TIME', 5)} ${left('ACTION', 7)} ${left('ULD', 10)} ${left('POS', 4)} ${right('WAS', 7)} ${right('NOW', 7)} ${right('DELTA', 7)}`);
  lmc.changes.forEach((c, i) => {
    out.push(`${left(String(i + 1).padStart(2, '0'), 2)} ${left(formatClock(c.at), 5)} ${left(c.action, 7)} ${left(c.uld_id, 10)} ${left(c.position, 4)} ${right(w(c.from), 7)} ${right(w(c.to), 7)} ${right(signed(c.to - c.from), 7)}`);
    out.push(...wrap(`${c.description}  AWB ${c.awb}${c.dg ? '  DG' : ''}`, '   ', '   '));
    out.push(...wrap(`REASON: ${c.reason}`, '   ', '   '));
  });

  out.push(rule('WEIGHT AND BALANCE'));
  out.push(`  CARGO AS PLANNED ........ ${right(w(lmc.plannedWeight), 7)} ${unit}`);
  out.push(`  CARGO NOW ............... ${right(w(lmc.currentWeight), 7)} ${unit}`);
  out.push(`  CHANGE (NET) ............ ${right(signed(lmc.weightDelta), 7)} ${unit}`);
  out.push(`  ZFW CG AS PLANNED ....... ${right(lmc.plannedCg.toFixed(1), 7)} PCT MAC`);
  out.push(`  ZFW CG NOW .............. ${right(lmc.currentCg.toFixed(1), 7)} PCT MAC`);
  out.push(`  CG SHIFT ................ ${right(`${Math.abs(lmc.cgShift) >= 0.05 ? (lmc.cgShift > 0 ? '+' : '-') : ''}${Math.abs(lmc.cgShift).toFixed(1)}`, 7)} PCT MAC`);
  if (cargoData?.cgSource) out.push(...wrap(`CG SOURCE: ${cargoData.cgSource}.`, '  ', '  '));

  out.push(rule('ACTION'));
  if (lmc.releaseRequired) {
    out.push('*** NEW RELEASE REQUIRED ***');
    lmc.reasons.forEach(r => out.push(...wrap(r, '- ', '  ')));
    out.push(...wrap(`PLAN AGAIN IN SIMBRIEF WITH A PAYLOAD OF ${w(lmc.currentWeight)} ${unit}.`));
  } else {
    out.push(...wrap(`NO NEW RELEASE REQUIRED: WITHIN ${LMC_WEIGHT_LIMIT} KG AND ${LMC_CG_LIMIT.toFixed(1)} PCT MAC OF THE LOAD ISSUED. THE LOAD NOW IS THE ONE ABOVE.`));
  }
  if (lmc.notocRevision) out.push(...wrap('DANGEROUS GOODS ARE AFFECTED: A REVISED NOTOC IS REQUIRED.'));
  out.push(...wrap('LIMITS ARE THE SIMULATION\'S OWN, NOT AN OPERATOR\'S.'));

  out.push(rule('', '='));
  out.push('LOADING SUPERVISOR: ______________________  DATE/TIME: ______________');
  out.push('CAPTAIN:            ______________________  DATE/TIME: ______________');
  out.push('*** END OF LMC ***');
  return out.join('\n') + '\n';
};
