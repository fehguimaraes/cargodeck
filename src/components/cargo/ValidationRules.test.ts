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
    const res = validateCargoLoad([cold('C', '5L'), electronics('E', '6L')], ctx);
    expect(ruleIds(res.infos)).toContain('coldChainProximity');
    expect(ruleIds(res.errors)).not.toContain('coldChainProximity');
    expect(ruleIds(res.warnings)).not.toContain('coldChainProximity');
    // informational findings must not make the load "invalid"
    expect(res.isValid).toBe(true);
  });

  it('does not treat live animals as cold chain', () => {
    const res = validateCargoLoad([animals('A', '5L'), electronics('E', '6L')], ctx);
    expect(ruleIds(res.infos)).not.toContain('coldChainProximity');
  });

  it('stays quiet when the cold cargo is not adjacent', () => {
    const res = validateCargoLoad([cold('C', '1L'), electronics('E', '8L')], ctx);
    expect(ruleIds(res.infos)).not.toContain('coldChainProximity');
  });

  it('lists each affected ULD only once', () => {
    const res = validateCargoLoad([cold('C', '5L'), electronics('E1', '5R'), electronics('E2', '6L')], ctx);
    const issue = res.infos.find(i => i.ruleId === 'coldChainProximity');
    expect(issue.affectedUlds.sort()).toEqual(['C', 'E1', 'E2']);
  });
});

describe('rule toggles', () => {
  const load = [cold('C', '5L'), electronics('E', '6L')];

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
      { ...cold('C', '5L') }, { ...electronics('E', '6L') }
    ];
    const off = { ...getDefaultEnabledRules(), coldChainProximity: false };
    const on = planMove(ulds, { ...ulds[1], position: '1L' }, 'B77F', null);
    const muted = planMove(ulds, { ...ulds[1], position: '1L' }, 'B77F', off);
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
