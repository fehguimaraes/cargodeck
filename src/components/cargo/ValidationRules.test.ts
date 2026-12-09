import { describe, it, expect } from 'vitest';
import { validateCargoLoad, getDefaultEnabledRules, getValidationRules } from './ValidationEngine';
import { mergeEnabledRules } from './RuleSettings';
import { planMove, evaluateLoad } from './MoveEngine';
import { AIRCRAFT_CONFIGS } from './AircraftData';

const uld = (id, position, extra = {}) => ({
  uld_id: id,
  uld_type: 'PMC',
  section: 'mainDeck',
  section_name: 'Main Deck',
  position,
  weight: 1000,
  tare_weight: 110,
  category: 'general_freight',
  flags: [],
  ...extra
});

const cold = (id, position) => uld(id, position, { category: 'pharmaceuticals', temp_controlled: true });
const electronics = (id, position) => uld(id, position, { category: 'electronics' });
const animals = (id, position) => uld(id, position, { category: 'live_animals', temp_controlled: true });

const ruleIds = (list) => list.map(i => i.ruleId);
// the proximity rule needs the aircraft layout
const ctx = { aircraftConfig: AIRCRAFT_CONFIGS['B77F'] };

describe('cold chain proximity', () => {
  it('is informational, not a caution/error', () => {
    const res = validateCargoLoad([cold('C', 'EL'), electronics('E', 'FL')], ctx);
    expect(ruleIds(res.infos)).toContain('coldChainProximity');
    expect(ruleIds(res.errors)).not.toContain('coldChainProximity');
    expect(ruleIds(res.warnings)).not.toContain('coldChainProximity');
    // informational findings must not make the load "invalid"
    expect(res.isValid).toBe(true);
  });

  it('does not treat live animals as cold chain', () => {
    const res = validateCargoLoad([animals('A', 'EL'), electronics('E', 'FL')], ctx);
    expect(ruleIds(res.infos)).not.toContain('coldChainProximity');
  });

  it('stays quiet when the cold cargo is not adjacent', () => {
    const res = validateCargoLoad([cold('C', 'AL'), electronics('E', 'HL')], ctx);
    expect(ruleIds(res.infos)).not.toContain('coldChainProximity');
  });

  it('lists each affected ULD only once', () => {
    const res = validateCargoLoad([cold('C', 'EL'), electronics('E1', 'ER'), electronics('E2', 'FL')], ctx);
    const issue = res.infos.find(i => i.ruleId === 'coldChainProximity');
    expect(issue.affectedUlds.sort()).toEqual(['C', 'E1', 'E2']);
  });
});

describe('rule toggles', () => {
  const load = [cold('C', 'EL'), electronics('E', 'FL')];

  it('defaults to every configurable rule on', () => {
    const defaults = getDefaultEnabledRules();
    expect(Object.keys(defaults).sort()).toEqual(getValidationRules().map(r => r.id).sort());
    expect(Object.values(defaults).every(Boolean)).toBe(true);
  });

  it('skips a rule that is switched off', () => {
    const off = { ...getDefaultEnabledRules(), coldChainProximity: false };
    expect(ruleIds(validateCargoLoad(load, ctx, off).infos)).not.toContain('coldChainProximity');
    expect(ruleIds(validateCargoLoad(load, ctx, getDefaultEnabledRules()).infos)).toContain('coldChainProximity');
  });

  it('never lets the non-configurable rules be switched off', () => {
    const overweight = { sectionWeights: { mainDeck: { name: 'Main Deck', weight: 99999, maxWeight: 100 } } };
    const allOff = Object.fromEntries(Object.keys(getDefaultEnabledRules()).map(id => [id, false]));
    const res = validateCargoLoad(load, overweight, allOff);
    expect(ruleIds(res.warnings)).toContain('sectionOverweight');
  });

  it('makes the move preview respect the toggles', () => {
    const ulds = [
      { ...cold('C', 'EL') }, { ...electronics('E', 'FL') }
    ];
    const off = { ...getDefaultEnabledRules(), coldChainProximity: false };
    const on = planMove(ulds, { ...ulds[1], position: 'AL' }, 'B77F', null);
    const muted = planMove(ulds, { ...ulds[1], position: 'AL' }, 'B77F', off);
    expect(ruleIds(on.diff.resolved)).toContain('coldChainProximity');
    expect(ruleIds(muted.diff.resolved)).not.toContain('coldChainProximity');
    expect(evaluateLoad(ulds, AIRCRAFT_CONFIGS['B77F'], off).validation.infos.map(i => i.ruleId))
      .not.toContain('coldChainProximity');
  });
});

describe('mergeEnabledRules', () => {
  const defaults = { a: true, b: true };

  it('uses stored booleans for known rules', () => {
    expect(mergeEnabledRules(defaults, { a: false })).toEqual({ a: false, b: true });
  });

  it('ignores unknown rules and non-boolean values', () => {
    expect(mergeEnabledRules(defaults, { a: 'no', zzz: false })).toEqual({ a: true, b: true });
  });

  it('falls back to defaults for missing or garbage storage', () => {
    expect(mergeEnabledRules(defaults, null)).toEqual(defaults);
    expect(mergeEnabledRules(defaults, 'oops')).toEqual(defaults);
  });

  it('does not mutate the defaults', () => {
    mergeEnabledRules(defaults, { a: false });
    expect(defaults).toEqual({ a: true, b: true });
  });
});

describe('dry ice rules', () => {
  const ice = (kg) => [{ id: 'UN1845', un: 'UN1845', psn: 'Dry ice', hazClass: '9', notoc: true, cao: false, unit: 'kg', packages: 1, netPerPackage: kg, totalNet: kg, pi: '954', erg: '9L' }];
  const iceUld = (id, position, kg, extra = {}) => uld(id, position, { dg_items: ice(kg), hazmat: true, ...extra });
  const hold = (id, position, kg, section = 'forwardHold') => iceUld(id, position, kg, { uld_type: 'AKE', section, section_name: section });
  const ids = (res) => [...res.warnings, ...res.errors, ...res.infos].map(i => i.ruleId);

  it('has the 777F limits: 2300 kg on the main deck, 500 kg across the lower deck', () => {
    const groups = (AIRCRAFT_CONFIGS['B77F'] as any).dryIceLimits;
    expect(groups.find(g => g.name === 'Main deck').limit).toBe(2300);
    expect(groups.find(g => g.name === 'Lower deck').limit).toBe(500);
  });
  it('flags dry ice above the main deck limit, and not below it', () => {
    expect(ids(validateCargoLoad([iceUld('A', 'AL', 1500), iceUld('B', 'BL', 800)], ctx))).not.toContain('dryIceLimit');
    const over = validateCargoLoad([iceUld('A', 'AL', 1500), iceUld('B', 'BL', 900)], ctx);
    expect(ids(over)).toContain('dryIceLimit');
    expect(over.warnings.find(w => w.ruleId === 'dryIceLimit').message).toMatch(/main deck: 2400 kg, limit 2300 kg/);
  });
  it('counts the lower holds and the bulk hold together', () => {
    const near = [hold('A', '11L', 200), hold('B', '41L', 200, 'aftHold')];
    expect(ids(validateCargoLoad(near, ctx))).not.toContain('dryIceLimit');
    const over = [...near, hold('C', 'BULK', 150, 'bulk')];
    expect(ids(validateCargoLoad(over, ctx))).toContain('dryIceLimit');
  });
  it('has no limit check for an aircraft without limits', () => {
    expect(ids(validateCargoLoad([iceUld('A', 'AL', 9000)], { aircraftConfig: { ...AIRCRAFT_CONFIGS['B77F'], dryIceLimits: undefined } }))).not.toContain('dryIceLimit');
  });
  it('flags dry ice with chilled cargo but not with frozen goods', () => {
    const chilled = iceUld('A', 'AL', 50, { category: 'seafood', temp_controlled: true, cargo_description: 'Fresh fish fillets' });
    const frozen = iceUld('B', 'BL', 50, { category: 'seafood', temp_controlled: true, cargo_description: 'Frozen seafood mix' });
    expect(ids(validateCargoLoad([chilled], ctx))).toContain('dryIceWithChilled');
    expect(ids(validateCargoLoad([frozen], ctx))).not.toContain('dryIceWithChilled');
  });
  it('flags dry ice in the compartment of live animals, once', () => {
    const res = validateCargoLoad([iceUld('A', 'AL', 50), animals('B', 'GL')], ctx);
    expect(ids(res)).toContain('dryIceNearAnimals');
    expect(ids(res)).not.toContain('aviDgSeparation');
    expect(ids(validateCargoLoad([hold('A', '11L', 50), animals('B', 'GL')], ctx))).not.toContain('dryIceNearAnimals');
  });
  it('can be switched off like the other rules', () => {
    const off = { ...getDefaultEnabledRules(), dryIceLimit: false };
    expect(ids(validateCargoLoad([iceUld('A', 'AL', 5000)], ctx, off))).not.toContain('dryIceLimit');
    expect(getValidationRules().map(r => r.id)).toEqual(expect.arrayContaining(['dryIceLimit', 'dryIceWithChilled', 'dryIceNearAnimals']));
  });
});
