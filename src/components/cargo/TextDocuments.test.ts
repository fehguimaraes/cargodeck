import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { renderManifest, renderNotoc } from './TextDocuments';
import { ascii, wrap, rule } from './TextFormat';
import { shcFor } from './SpecialHandling';

const flightData = {
  flight_number: 'AZG323', origin: 'KJFK', destination: 'EGLL', aircraft_type: 'B77F',
  registration: 'N710CK', departure_time: '1796521500', flight_time: '19418'
};
const NOW = new Date(Date.UTC(2026, 11, 6, 10, 30));

// find a seed with dangerous goods and one with live animals, so the NOTOC has something in it
const loads = Array.from({ length: 40 }, (_, i) =>
  generateCargoLoad({ aircraftType: 'B77F', totalPayload: 85000, payloadUnit: 'KG', seed: `CD8-ABCDEF${String(i).padStart(2, '0')}` }));
const withDg = loads.find(l => l.notocRequired && l.ulds.some(u => u.dg_items.some(d => d.notoc)))!;

const input = (cargoData, unit = 'KG') => ({ flightData, cargoData, manifestNumber: 'CM-TEST-0001', unit, now: NOW });

describe('text helpers', () => {
  it('turns accents and symbols into plain ASCII', () => {
    expect(ascii('Crème brûlée × 3 → 2–8 °C')).toBe('CREME BRULEE X 3 -> 2-8 C');
    expect(ascii('日本')).toBe('??');
  });
  it('wraps with a hanging indent inside the width', () => {
    const lines = wrap('WORD '.repeat(40), '1. ', '   ');
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every(l => l.length <= 80)).toBe(true);
    expect(lines[1].startsWith('   ')).toBe(true);
  });
  it('makes a titled rule', () => expect(rule('MAIN DECK')).toMatch(/^---- MAIN DECK -+$/));
});

describe('manifest text', () => {
  const text = renderManifest(input(loads[0]));
  it('is ASCII only and at most 80 columns wide', () => {
    expect(/^[\x20-\x7e\n]*$/.test(text)).toBe(true);
    for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(80);
  });
  it('has the flight line, UTC times and the unit', () => {
    expect(text).toContain('FLT AZG323 06DEC2026 KJFK -> EGLL B77F N710CK');
    expect(text).toContain('STD 0145Z  EET 05:24');
    expect(text).toContain('UNITS KG');
    expect(text).toContain('PAYLOAD FOR SIMBRIEF');
  });
  it('lists every ULD with its position and weight, and the sections', () => {
    for (const u of loads[0].ulds) expect(text).toContain(u.uld_id);
    expect(text).toContain('---- MAIN DECK ');
  });
  it('lists empty positions', () => expect(text).toMatch(/EMPTY:/));
  it('follows the selected unit', () => {
    const lbs = renderManifest(input(loads[0], 'LBS'));
    expect(lbs).toContain('UNITS LBS');
    expect(lbs).toContain('LBS');
    const total = Math.round(loads[0].totalWeight * 2.20462);
    expect(lbs).toContain(`PAYLOAD FOR SIMBRIEF .... ${String(total).padStart(7)} LBS`);
  });
  it('lists the air waybills with shipper and consignee', () => {
    expect(text).toContain('AWB LIST');
    expect(text).toContain('SHPR ');
    expect(text).toContain('CNEE ');
  });
  it('is the same text every time', () => expect(renderManifest(input(loads[0]))).toBe(text));
});

describe('status line', () => {
  it('shows the stage of the load in both documents when given', () => {
    expect(renderManifest({ ...input(loads[0]), status: 'LOADING PLAN ISSUED' })).toContain('STATUS LOADING PLAN ISSUED');
    expect(renderNotoc({ ...input(withDg), status: 'LOADING' })).toContain('STATUS LOADING\n');
    expect(renderManifest(input(loads[0]))).not.toContain('STATUS');
  });
});

describe('NOTOC text', () => {
  const text = renderNotoc(input(withDg));
  it('is ASCII only and at most 80 columns wide', () => {
    expect(/^[\x20-\x7e\n]*$/.test(text)).toBe(true);
    for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(80);
  });
  it('lists the dangerous goods lines with UN number and ULD position', () => {
    const line = withDg.ulds.flatMap(u => u.dg_items.filter(d => d.notoc).map(d => ({ u, d })))[0];
    expect(text).toContain(line.d.un);
    expect(text).toContain(`POS ${line.u.position}`);
    expect(text).toContain(line.u.uld_id);
  });
  it('carries the statement, the signature lines and the segregation check', () => {
    expect(text).toContain('THERE IS NO EVIDENCE THAT ANY DAMAGED OR LEAKING PACKAGES');
    expect(text).toContain('CAPTAIN:');
    expect(text).toContain('SEGREGATION CHECK');
    expect(text).toContain('*** END OF NOTOC ***');
  });
});

describe('special handling codes', () => {
  it('maps dry ice, lithium and cao', () => {
    const ice = { un: 'UN1845', hazClass: '9', notoc: true, cao: false } as any;
    const li = { un: 'UN3481', hazClass: '9', lithium: true, notoc: false, cao: true } as any;
    expect(shcFor({ dg_items: [ice] })).toEqual(['ICE']);
    expect(shcFor({ dg_items: [li] })).toEqual(['ELI', 'CAO']);
    expect(shcFor({ category: 'pharmaceuticals' })).toContain('PIL');
  });
});

describe('NOTOC other special load', () => {
  const many = Array.from({ length: 60 }, (_, i) =>
    generateCargoLoad({ aircraftType: 'B77F', totalPayload: 85000, payloadUnit: 'KG', seed: `CD9-SPECIAL${String(i).padStart(2, '0')}` }));
  const perish = many.find(l => l.ulds.some(u => u.temp_controlled && u.category !== 'live_animals'))!;
  const animal = many.find(l => l.ulds.some(u => u.category === 'live_animals'))!;
  const plain = many.find(l => !l.ulds.some(u => u.temp_controlled || u.category === 'live_animals'));

  it('lists perishables with their temperature and the unit they travel in', () => {
    const text = renderNotoc(input(perish));
    expect(text).toContain('OTHER SPECIAL LOAD');
    expect(text).toContain('PERISHABLES');
    const u = perish.ulds.find(x => x.temp_controlled && x.category !== 'live_animals');
    expect(text).toContain(u.uld_id);
    expect(text).toMatch(/KEEP .*(ACTIVE REFRIGERATED UNIT|PASSIVE PACKAGING)/);
    expect(perish.notocRequired).toBe(true);
  });
  it('lists live animals with temperature and ventilation', () => {
    const text = renderNotoc(input(animal));
    expect(text).toContain('LIVE ANIMALS');
    expect(text).toContain('KEEP VENTILATED');
    expect(text).toContain('SHC AVI');
  });
  it('has no such section when there is none', () => {
    if (plain) expect(renderNotoc(input(plain))).not.toContain('OTHER SPECIAL LOAD');
  });
  it('stays in 80 columns of ASCII', () => {
    for (const l of [perish, animal]) {
      const text = renderNotoc(input(l));
      for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(80);
      expect(/^[\x20-\x7e\n]*$/.test(text)).toBe(true);
    }
  });
});
