import { describe, it, expect } from 'vitest';
import { AIRCRAFT_CONFIGS, isListed, listedAircraft } from './AircraftData';

describe('which aircraft the app offers', () => {
  it('lists only the 777F', () => {
    expect(listedAircraft().map(([code]) => code)).toEqual(['B77F']);
    expect(isListed('B77F')).toBe(true);
  });

  it('keeps the other aircraft in the code, hidden', () => {
    const hidden = Object.keys(AIRCRAFT_CONFIGS).filter(code => code !== 'B77F');
    expect(hidden.length).toBeGreaterThan(5);
    for (const code of hidden) expect(isListed(code), code).toBe(false);
  });

  it('knows nothing of aircraft that do not exist', () => {
    expect(isListed('XXXX')).toBe(false);
  });

  it('marks every aircraft one way or the other', () => {
    for (const [code, config] of Object.entries<{ listed?: boolean }>(AIRCRAFT_CONFIGS)) {
      expect(typeof config.listed, code).toBe('boolean');
    }
  });
});
