import { describe, it, expect } from 'vitest';
import { PMDG_777F_TRIM_READINGS as R } from './StabTrim';

describe('777F stab trim readings', () => {
  it('has the two flap 5 series, 14 CGs each', () => {
    expect(R.length).toBe(28);
    expect(R.filter(r => r.tow === 300000).length).toBe(14);
  });
  it('never rises with the CG and is higher at the higher weight', () => {
    for (const tow of [200000, 300000]) {
      const s = R.filter(r => r.tow === tow).sort((a, b) => a.cg - b.cg);
      for (let i = 1; i < s.length; i++) expect(s[i].trim).toBeLessThanOrEqual(s[i - 1].trim);
    }
    for (let cg = 17; cg <= 30; cg++) {
      const at = (tow: number) => R.find(r => r.tow === tow && r.cg === cg)!.trim;
      expect(at(300000)).toBeGreaterThan(at(200000));
    }
  });
});
