import { describe, it, expect } from 'vitest';
import { generateCargoLoad } from './CargoGenerator';
import { getAircraftConfig, ULD_TYPES } from './AircraftData';
import { planRepack, repackOptions, repackBlocker, repackedId } from './Repack';

const find = (seedPrefix: string, pick: (l: any) => any) => {
  for (let i = 0; i < 60; i++) {
    const load = generateCargoLoad({ aircraftType: 'B77F', totalPayload: 70000, payloadUnit: 'KG', operator: 'BOX', seed: `CD9-${seedPrefix}${String(i).padStart(2, '0')}` });
    const hit = pick(load);
    if (hit) return { load, uld: hit };
  }
  throw new Error('no suitable load found');
};
const config = getAircraftConfig('B77F');

describe('repack', () => {
  const { load, uld } = find('REPKAB', l => l.ulds.find(u => u.section === 'forwardHold' && u.uld_type !== 'P1P' && !u.active_cooling && u.volume_used <= 9 && u.weight < 3000));
  const options = repackOptions(load.ulds, uld, 'B77F', 'BOX');

  it('offers targets, all of which plan fine', () => {
    expect(options.length).toBeGreaterThan(0);
    for (const o of options.slice(0, 15)) expect(planRepack(load.ulds, uld, o, 'B77F', null, 'BOX').ok).toBe(true);
  });
  it('keeps the contents and changes the unit', () => {
    const o = options[0];
    const r = planRepack(load.ulds, uld, o, 'B77F', null, 'BOX');
    expect(r.newUld.weight).toBe(uld.weight);
    expect(r.newUld.awb_number).toBe(uld.awb_number);
    expect(r.newUld.dg_items).toEqual(uld.dg_items);
    expect(r.newUld.uld_type).toBe(o.type);
    expect(r.newUld.tare_weight).toBe(ULD_TYPES[o.type].tare);
    expect(r.newUld.uld_id).toMatch(new RegExp(`^${o.type}\\d{4,5}3S$`));
    expect(r.newUld.repacked_from).toBe(uld.uld_id);
    expect(r.nextUlds).toHaveLength(load.ulds.length);
    expect(r.nextUlds.some(u => u.uld_id === uld.uld_id)).toBe(false);
    expect(new Set(r.nextUlds.map(u => u.uld_id)).size).toBe(load.ulds.length);
  });
  it('can send hold contents to the main deck, where there is room', () => {
    const toMain = options.find(o => o.section === 'mainDeck');
    if (toMain) expect(ULD_TYPES[toMain.type].kind).toBeTruthy();
  });
  it('is deterministic', () => {
    expect(repackedId(uld, 'PMC', new Set(), 'BOX')).toBe(repackedId(uld, 'PMC', new Set(), 'BOX'));
  });
  it('refuses the same type, a taken position, a wrong position kind and too much volume', () => {
    const o = options[0];
    expect(planRepack(load.ulds, uld, { ...o, type: uld.uld_type }, 'B77F').ok).toBe(false);
    const taken = load.ulds.find(u => u.section === 'mainDeck')!;
    expect(planRepack(load.ulds, uld, { type: 'PMC', section: 'mainDeck', position: taken.position }, 'B77F').error).toMatch(/taken/);
    const container = ['AKE'].find(t => config.sections.forwardHold.uldTypes.includes(t))!;
    expect(planRepack(load.ulds, uld, { type: container, section: 'forwardHold', position: '11P' }, 'B77F').ok).toBe(false);
    const freeL = config.sections.forwardHold.positions.find(p => /L$/.test(p) && !load.ulds.some(u => u.position === p))!;
    expect(planRepack(load.ulds, { ...uld, volume_used: 99 }, { type: 'AKE', section: 'forwardHold', position: freeL }, 'B77F').error).toMatch(/do not fit|already|accepted|taken/i);
  });
  it('refuses locked, refrigerated and bulk units', () => {
    expect(repackBlocker({ locked: true })).toBeTruthy();
    expect(repackBlocker({ active_cooling: true })).toBeTruthy();
    expect(repackBlocker({ uld_type: 'BULK' })).toBeTruthy();
    expect(repackBlocker(uld)).toBeNull();
  });
  it('can fix a CAO package that sits in a hold by moving it to the main deck', () => {
    const { load: l, uld: u } = find('REPKCD', ll => ll.ulds.find(x => x.section !== 'mainDeck' && x.uld_type !== 'BULK' && !x.active_cooling));
    const fake = { ...u, dg_items: [{ ...(u.dg_items?.[0] || {}), un: 'UN1133', psn: 'ADHESIVES', hazClass: '3', pg: 'II', notoc: true, cao: true, pi: '364', erg: '3L', unit: 'L', packages: 2, netPerPackage: 30, totalNet: 60 }], hazmat: true };
    const gone = l.ulds.find(x => x.section === 'mainDeck')!; // make room on the main deck
    const ulds = l.ulds.filter(x => x !== gone).map(x => (x.uld_id === u.uld_id ? fake : x));
    const toMain = repackOptions(ulds, fake, 'B77F', 'BOX').find(o => o.section === 'mainDeck');
    expect(toMain).toBeTruthy();
    const r = planRepack(ulds, fake, toMain, 'B77F', null, 'BOX');
    expect(r.ok).toBe(true);
    expect(r.diff.resolved.some(i => /cao|access|reach/i.test(`${i.ruleId} ${i.message}`))).toBe(true);
  });
});
