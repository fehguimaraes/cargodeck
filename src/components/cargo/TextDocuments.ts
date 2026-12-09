// The Cargo Manifest and the NOTOC as plain text: 80 columns, ASCII only, upper case, like
// something printed by a legacy system. The screen preview, the printout, the clipboard and the
// .txt download all use these exact strings, so what is shown is what is copied.

import { getAircraftConfig, convertWeight } from './AircraftData';
import { positionRow } from './Adjacency';
import { documentDate, formatDuration, epochToDate } from './FlightFormat';
import { partLabel } from './ShipmentInfo';
import { buildNotocItems, SEGREGATION_NOTE } from './DangerousGoods';
import { buildSegregationReport } from './SegregationReport';
import { shcFor } from './SpecialHandling';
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
      out.push(`${left(u.position, 4)} ${left(u.uld_id, 10)} ${right(w(u.weight), 6)} ${left(u.awb_number ? shpOf(u.awb_number) : '', 3)} ${left(contentOf(u), CONTENT_WIDTH)} ${fit21(shcFor(u).join(' '))}`.trimEnd());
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

export const renderNotoc = ({ flightData, cargoData, manifestNumber, unit: unitRaw, now = new Date(), status, lmc }: TextDocumentInput): string => {
  const config = getAircraftConfig(flightData.aircraft_type);
  const ulds: any[] = cargoData.ulds || [];
  const live = buildNotocItems(ulds);
  const legacy = live.length === 0 && (cargoData.notocItems || []).length > 0;
  const items: any[] = live.length > 0 ? live : (cargoData.notocItems || []);
  const animals = ulds.filter(u => u.category === 'live_animals');
  const out: string[] = [];

  out.push(split('CARGODECK - NOTOC', manifestNumber || ''));
  out.push('NOTIFICATION TO CAPTAIN - SPECIAL LOAD / DANGEROUS GOODS');
  out.push('SIMULATION DOCUMENT - NOT FOR REAL OPERATIONS');
  out.push(rule('', '='));
  out.push(...flightLine(flightData, now));
  out.push(`UNITS ${unitOf(unitRaw)}${cargoData.seed ? `  SEED ${cargoData.seed}` : ''}`);
  if (status) out.push(`STATUS ${ascii(status)}`);
  if (lmc?.notocRevision) out.push('REVISED NOTOC: DANGEROUS GOODS CHANGED AFTER THE PLAN. SEE LMC.');
  out.push(rule('', '='));

  out.push(rule('DANGEROUS GOODS'));
  if (items.length === 0) out.push('NONE');
  items.forEach((item, i) => {
    const num = String(i + 1).padStart(2, '0');
    const cls = `${item.class}${item.subsidiary_risk ? `(${item.subsidiary_risk})` : ''}`;
    out.push(`${num} ${left(item.un_number, 6)} ${left(`CLASS ${cls}`, 14)} ${left(item.packing_group ? `PG ${item.packing_group}` : 'PG -', 6)} ${item.cao ? 'CAO' : ''}`.trimEnd());
    out.push(...wrap(item.proper_shipping_name, '   ', '   '));
    out.push(...wrap(`${String(item.quantity).replace(/×/g, 'X')} = ${item.net_weight} NET`, '   QTY ', '       '));
    out.push(...wrap(`POS ${item.position || '?'} ${item.section_name || ''}  ULD ${item.uld_id}${item.awb_number ? `  AWB ${item.awb_number}` : ''}`, '   ', '   '));
    if (!legacy) out.push(`   PI ${item.packing_instruction}   ERG ${item.erg}`);
  });

  const notes = [...new Set(live.filter(i => i.note).map(i => `${i.un_number}: ${i.note}`))];
  if (notes.length > 0) {
    out.push(rule('NOTES'));
    notes.forEach((note, i) => out.push(...wrap(note, `${i + 1}. `, '   ')));
  }

  if (!legacy) {
    const report = buildSegregationReport(ulds, config);
    out.push(rule('SEGREGATION CHECK'));
    if (report.rows.length === 0) {
      out.push(...wrap('NO PAIR OF THE LINES ABOVE HAS LABELS THAT MUST BE SEGREGATED.'));
    } else {
      out.push(`${left('ULD / POS', 20)} ${left('ULD / POS', 20)} ${left('LABELS', 7)} ${left('PLACEMENT', 15)} RESULT`);
      for (const row of report.rows) {
        out.push(`${left(`${row.a} ${row.posA}`, 20)} ${left(`${row.b} ${row.posB}`, 20)} ${left(row.labels, 7)} ${left(row.placement, 15)} ${row.ok ? 'OK' : 'CONFLICT'}`.trimEnd());
      }
    }
    out.push(...wrap(`RULE: NOT IN THE SAME ULD, NOT IN ADJACENT ROWS. ${report.unrestricted} OTHER PAIR(S) HAVE NO SEGREGATION REQUIREMENT BETWEEN THEIR LABELS.`));
    out.push(...wrap(`SIMULATION: ${SEGREGATION_NOTE}`));
  }

  const perishables = ulds.filter(u => u.category !== 'live_animals' && u.temp_controlled);
  if (animals.length > 0 || perishables.length > 0) {
    const entry = (u: any, extra: string[]) => {
      out.push(...wrap(`${u.position} ${u.uld_id} AWB ${u.awb_number} ${u.cargo_description}`, '', '    '));
      const codes = shcFor(u).join(' ');
      if (codes) out.push(`    SHC ${codes}`);
      extra.forEach(line => out.push(...wrap(line, '    ', '    ')));
    };
    out.push(rule('OTHER SPECIAL LOAD'));
    if (animals.length > 0) {
      out.push('LIVE ANIMALS');
      for (const u of animals) {
        entry(u, [
          `KEEP ${u.temp_requirement || 'AT A SAFE TEMPERATURE'}. KEEP VENTILATED AND ACCESSIBLE. KEEP AWAY FROM DRY ICE.`,
          u.section === 'bulk' ? 'BULK HOLD: SET THE HEATING FOR THE ANIMALS.' : ''
        ].filter(Boolean));
      }
    }
    if (perishables.length > 0) {
      out.push('PERISHABLES');
      for (const u of perishables) {
        const unit = u.active_cooling ? 'ACTIVE REFRIGERATED UNIT, CHECK POWER.' : 'NO ACTIVE COOLING: PASSIVE PACKAGING.';
        entry(u, [
          `KEEP ${u.temp_requirement || 'WITHIN THE DECLARED RANGE'}. ${unit}`,
          u.section === 'bulk' ? 'BULK HOLD: HEATED, NOT COOLED. SET THE HEATING FOR THIS CARGO.' : ''
        ].filter(Boolean));
      }
    }
  }

  out.push(rule('HANDLING'));
  [
    'CAO: PACKAGE BEARS THE CARGO AIRCRAFT ONLY LABEL. LOADED WHERE IT CAN BE SEEN AND REACHED (MAIN DECK). EXEMPT: CLASS 3 PG III WITHOUT SUBSIDIARY RISK, 6.1, 6.2, 7 AND 9.',
    'ERG = EMERGENCY RESPONSE DRILL CODE. EMERGENCY RESPONSE INFORMATION AVAILABLE IN COCKPIT.',
    'CARGO AREA FIRE SUPPRESSION SYSTEM OPERATIONAL.'
  ].forEach((t, i) => out.push(...wrap(t, `${i + 1}. `, '   ')));

  out.push(rule('', '='));
  out.push(...wrap('THERE IS NO EVIDENCE THAT ANY DAMAGED OR LEAKING PACKAGES CONTAINING DANGEROUS GOODS HAVE BEEN LOADED ON THE AIRCRAFT.'));
  out.push('');
  out.push('LOADING SUPERVISOR: ______________________  DATE/TIME: ______________');
  out.push('CAPTAIN:            ______________________  DATE/TIME: ______________');
  out.push(`ISSUED ${dayCode(now)} ${zuluTime(now)}`);
  out.push('*** END OF NOTOC ***');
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
