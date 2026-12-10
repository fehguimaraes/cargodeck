// Which validation rules the user has switched on, kept in localStorage between visits.

import { getDefaultEnabledRules } from './ValidationEngine';

const STORAGE_KEY = 'cargodeck.enabledRules';

/**
 * Combine the defaults with whatever was stored. Only known rules are kept, and a rule that
 * is missing from storage (e.g. added in a later version) falls back to its default.
 */
export const mergeEnabledRules = (
  defaults: Record<string, boolean>,
  stored: unknown
): Record<string, boolean> => {
  const merged = { ...defaults };
  if (stored && typeof stored === 'object') {
    for (const id of Object.keys(defaults)) {
      const value = (stored as Record<string, unknown>)[id];
      if (typeof value === 'boolean') merged[id] = value;
    }
  }
  return merged;
};

export const loadEnabledRules = (): Record<string, boolean> => {
  const defaults = getDefaultEnabledRules();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return mergeEnabledRules(defaults, raw ? JSON.parse(raw) : null);
  } catch {
    return defaults; // storage unavailable or corrupted: just use the defaults
  }
};

export const saveEnabledRules = (rules: Record<string, boolean>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // private mode / quota: the setting simply won't persist
  }
};
