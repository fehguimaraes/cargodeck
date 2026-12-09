import { describe, it, expect } from 'vitest';
import { AIRCRAFT_CONFIGS } from './AircraftData';
import {
  checkFit, getSlotOptions, getSectionOptions, pickDefaultPosition, planMove, diffValidation, evaluateLoad
} from './MoveEngine';

const AC = 'B77F';
const config = AIRCRAFT_CONFIGS[AC];

const make = (id, section, position, extra = {}) => ({
  uld_id: id,
  uld_type: section === 'mainDeck' ? 'PMC' : 'AKE',
  position,
  section,
  section_name: config.sections[section].name,
  weight: 1000,
  tare_weight: 70,
  category: 'general_freight',
  flags: [],
  ...extra
});

const dg = (id, section, position, extra = {}) => make(id, section, position, { hazmat: true, flags: ['DG'], ...extra });
const avi = (id, section, position) => make(id, section, position, { category: 'live_animals', flags: ['AVI'] });

describe('checkFit', () => {
  it('rejects ULD types the section does not accept', () => {
    expect(checkFit(make('A', 'mainDeck', 'AL'), 'forwardHold', config).ok).toBe(false);
  });

  it('rejects ULDs heavier than their own type allows', () => {
    const heavy = make('A', 'forwardHold', '11L', { weight: 1600 });
    const res = checkFit(heavy, 'aftHold', config);
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/1588 kg limit of a AKE/);
  });

  it('accepts a compatible section', () => {
    expect(checkFit(make('A', 'forwardHold', '11L'), 'aftHold', config)).toEqual({ ok: true });
  });
});

describe('slot options', () => {
  const ulds = [make('A', 'forwardHold', '11L'), make('B', 'aftHold', '31L')];

  it('lists occupants and marks the current slot', () => {
    const opts = getSlotOptions(ulds[0], 'aftHold', ulds, config);
    expect(opts.find(o => o.position === '31L').occupant.uld_id).toBe('B');
    expect(opts.find(o => o.position === '32L').occupant).toBeNull();
    const same = getSlotOptions(ulds[0], 'forwardHold', ulds, config);
    expect(same.find(o => o.position === '11L').isCurrent).toBe(true);
  });

  it('disables every slot of an incompatible section', () => {
    const opts = getSlotOptions(ulds[0], 'mainDeck', ulds, config);
    expect(opts.every(o => !o.available)).toBe(true);
  });

  it('disables a swap when the occupant would not fit the slot being vacated', () => {
    // main deck PMC cannot go to the hold, so swapping with it from a hold slot is impossible
    const mover = make('A', 'forwardHold', '11L');
    const pmc = make('P', 'mainDeck', 'AL');
    const opts = getSlotOptions(mover, 'mainDeck', [mover, pmc], config);
    expect(opts.every(o => !o.available)).toBe(true);
  });

  it('lets an over-limit ULD be moved within its own section', () => {
    // the generator can produce e.g. P1Ps above the section limit; editing them in place must work
    const heavy = make('H', 'forwardHold', '11L', { weight: 2500 });
    const opts = getSlotOptions(heavy, 'forwardHold', [heavy], config);
    expect(opts.find(o => o.position === '12L').available).toBe(true);
    // ...but it cannot cross into a section whose limit it exceeds
    expect(getSlotOptions(heavy, 'aftHold', [heavy], config).every(o => !o.available)).toBe(true);
  });

  it('prefers a free position when changing section', () => {
    expect(pickDefaultPosition(ulds[0], 'aftHold', ulds, config)).toBe('31R');
  });

  it('exposes unavailable sections with a reason', () => {
    const sections = getSectionOptions(ulds[0], config);
    expect(sections.find(s => s.key === 'mainDeck')).toMatchObject({ available: false });
    expect(sections.find(s => s.key === 'aftHold')).toMatchObject({ available: true });
  });
});

describe('planMove', () => {
  it('fixes AVI/DG in the same section by moving one of them', () => {
    const ulds = [dg('DG1', 'forwardHold', '11L'), avi('AV1', 'forwardHold', '12L')];
    const before = evaluateLoad(ulds, config).validation;
    expect(before.warnings.map(w => w.ruleId)).toContain('aviDgSeparation');

    const plan = planMove(ulds, { ...ulds[1], section: 'aftHold', position: '31L' }, AC);
    expect(plan.ok).toBe(true);
    expect(plan.diff.resolved.map(i => i.ruleId)).toContain('aviDgSeparation');
    expect(plan.diff.introduced).toHaveLength(0);
    expect(plan.after.validation.warnings).toHaveLength(0);
  });

  it('swaps with the occupant of the target slot', () => {
    const ulds = [dg('DG1', 'forwardHold', '11L'), make('B', 'aftHold', '31L')];
    const plan = planMove(ulds, { ...ulds[0], section: 'aftHold', position: '31L' }, AC);
    expect(plan.ok).toBe(true);
    expect(plan.swapped).toMatchObject({ uld_id: 'B', section: 'forwardHold', position: '11L' });
    expect(plan.updates.map(u => u.uld_id)).toEqual(['DG1', 'B']);
    // no two ULDs share a slot afterwards
    const slots = plan.nextUlds.map(u => `${u.section}:${u.position}`);
    expect(new Set(slots).size).toBe(slots.length);
  });

  it('reports a warning the move would create', () => {
    const ulds = [dg('DG1', 'forwardHold', '11L'), avi('AV1', 'aftHold', '31L')];
    const plan = planMove(ulds, { ...ulds[0], section: 'aftHold', position: '32L' }, AC);
    expect(plan.ok).toBe(true);
    expect(plan.diff.introduced.map(i => i.ruleId)).toContain('aviDgSeparation');
  });

  it('refuses incompatible moves', () => {
    const ulds = [make('A', 'forwardHold', '11L')];
    const plan = planMove(ulds, { ...ulds[0], section: 'mainDeck', position: 'AL' }, AC);
    expect(plan.ok).toBe(false);
    expect(plan.error).toMatch(/not accepted/);
  });

  it('refuses a swap whose partner would not fit the vacated section', () => {
    const mover = make('A', 'forwardHold', '11L');
    const overweight = make('B', 'aftHold', '31L', { weight: 1700 });
    const plan = planMove([mover, overweight], { ...mover, section: 'aftHold', position: '31L' }, AC);
    expect(plan.ok).toBe(false);
    expect(plan.error).toMatch(/Cannot swap with B/);
  });

  it('allows saving an over-limit ULD that stays in its slot', () => {
    const heavy = make('H', 'forwardHold', '11L', { weight: 2500 });
    expect(planMove([heavy], { ...heavy, cargo_description: 'x' }, AC).ok).toBe(true);
  });

  it('refuses a position that does not exist in the section', () => {
    const ulds = [make('A', 'forwardHold', '11L')];
    const plan = planMove(ulds, { ...ulds[0], position: '99Z' }, AC);
    expect(plan.ok).toBe(false);
  });

  it('does not touch the input list', () => {
    const ulds = [dg('DG1', 'forwardHold', '11L'), make('B', 'aftHold', '31L')];
    const snapshot = JSON.stringify(ulds);
    planMove(ulds, { ...ulds[0], section: 'aftHold', position: '31L' }, AC);
    expect(JSON.stringify(ulds)).toBe(snapshot);
  });
});

describe('diffValidation', () => {
  it('keeps unchanged issues in "remaining"', () => {
    const ulds = [dg('D', 'bulk', 'BULK', { uld_type: 'BULK' })];
    const v = evaluateLoad(ulds, config).validation;
    const diff = diffValidation(v, v);
    expect(diff.resolved).toHaveLength(0);
    expect(diff.remaining.length).toBeGreaterThan(0);
  });
});


describe('lower hold rows: a pallet or two containers', () => {
  const pallet = (id, position, extra = {}) => make(id, 'forwardHold', position, { uld_type: 'P1P', weight: 2000, ...extra });
  const box = (id, position, extra = {}) => make(id, 'forwardHold', position, extra);

  it('offers a container only L and R positions, and a pallet only P positions', () => {
    const container = getSlotOptions(box('A', '11L'), 'forwardHold', [box('A', '11L')], config).map(o => o.position);
    expect(container.every(p => !p.endsWith('P'))).toBe(true);
    expect(container).toContain('13R');
    const palletOptions = getSlotOptions(pallet('P', '11P'), 'forwardHold', [pallet('P', '11P')], config).map(o => o.position);
    expect(palletOptions.every(p => p.endsWith('P'))).toBe(true);
    expect(palletOptions).toContain('23P');
  });

  it('blocks a container from a row that holds a pallet, and a pallet from a row with a container', () => {
    const ulds = [pallet('P', '12P'), box('A', '11L'), box('B', '13R')];
    const toPalletRow = getSlotOptions(ulds[1], 'forwardHold', ulds, config).find(o => o.position === '12L');
    expect(toPalletRow.available).toBe(false);
    expect(toPalletRow.reason).toMatch(/holds a pallet/);
    const toBoxRow = getSlotOptions(ulds[0], 'forwardHold', ulds, config).find(o => o.position === '13P');
    expect(toBoxRow.available).toBe(false);
    expect(toBoxRow.reason).toMatch(/already holds a container/);
  });

  it('lets a container move beside another container in the same row', () => {
    const ulds = [box('A', '11L'), box('B', '12L')];
    expect(getSlotOptions(ulds[0], 'forwardHold', ulds, config).find(o => o.position === '12R').available).toBe(true);
  });

  it('refuses to plan a container into a pallet position, or a pallet into a container position', () => {
    const ulds = [box('A', '11L'), pallet('P', '12P')];
    expect(planMove(ulds, { ...ulds[0], position: '13P' }, AC)).toMatchObject({ ok: false });
    expect(planMove(ulds, { ...ulds[0], position: '13P' }, AC).error).toMatch(/pallet position/);
    expect(planMove(ulds, { ...ulds[1], position: '13L' }, AC).error).toMatch(/container position/);
  });

  it('only swaps a pallet with a pallet and a container with a container', () => {
    const ulds = [box('A', '11L'), box('B', '12R')];
    const plan = planMove(ulds, { ...ulds[0], position: '12R' }, AC);
    expect(plan.ok).toBe(true);
    expect(plan.swapped).toMatchObject({ uld_id: 'B', position: '11L' });
  });
});
