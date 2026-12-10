import { describe, it, expect } from 'vitest';
import { initialFlow, issuePlan, revokePlan, beginLoading, setSpeed, advance, elapsedAt, canEdit, reset } from './LoadingFlow';

describe('loading flow', () => {
  it('goes planning, issued, loading, complete, and only the plan can be edited', () => {
    let f = initialFlow();
    expect(canEdit(f)).toBe(true);
    f = issuePlan(f); expect(f.phase).toBe('issued'); expect(canEdit(f)).toBe(false);
    f = beginLoading(f, 1000); expect(f.phase).toBe('loading');
    f = advance(f, 1000 + 100_000, 600); expect(f.phase).toBe('complete');
    expect(canEdit(f)).toBe(false);
  });
  it('can take the plan back before loading, not after', () => {
    expect(revokePlan(issuePlan(initialFlow())).phase).toBe('planning');
    const loading = beginLoading(issuePlan(initialFlow()), 0);
    expect(revokePlan(loading).phase).toBe('loading');
  });
  it('does not skip stages', () => {
    expect(beginLoading(initialFlow(), 0).phase).toBe('planning');
    expect(issuePlan(beginLoading(issuePlan(initialFlow()), 0)).phase).toBe('loading');
  });
  it('keeps the progress when the speed changes, and pauses at 0', () => {
    let f = beginLoading({ ...issuePlan(initialFlow()), speed: 10 }, 0);
    expect(elapsedAt(f, 10_000)).toBe(100);
    f = setSpeed(f, 10_000, 30);
    expect(elapsedAt(f, 10_000)).toBe(100);
    expect(elapsedAt(f, 20_000)).toBe(400);
    f = setSpeed(f, 20_000, 0);
    expect(elapsedAt(f, 90_000)).toBe(400);
  });
  it('stays in loading until the total is reached', () => {
    const f = beginLoading({ ...issuePlan(initialFlow()), speed: 1 }, 0);
    expect(advance(f, 599_000, 600)).toBe(f);
    expect(advance(f, 600_000, 600).phase).toBe('complete');
  });
  it('resets', () => expect(reset().phase).toBe('planning'));
});
