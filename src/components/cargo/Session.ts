// The session kept between visits: the flight, the load, the edits and where the loading is.
//
// It lives only in this browser (localStorage) and is never sent anywhere. A cookie would not do:
// it is limited to about 4 KB and goes to the server with every request.
//
// Pure functions turn the screen state into text and back; the few functions that touch
// localStorage swallow every error (private mode, quota, corrupted data) and start clean.

import { elapsedAt } from './LoadingFlow';
import type { Flow } from './LoadingFlow';
import type { LoadingScript } from './Events';
import { DATA_VERSION } from './Random';

export const SESSION_VERSION = 1;
const STORAGE_KEY = 'cargodeck.session.v1';

export interface SessionState {
  flightData: any;
  plannedCargo: any;
  manifestNumber: string | null;
  config: any;
  selectedScenario: string | null;
  selectedPreset: string | null;
  flow: Flow;
  loadingScript: LoadingScript | null;
  /** the editions of the Loadsheet issued so far (see Loadsheet.ts) */
  loadsheetEdition?: any;
}

const PHASES = ['planning', 'issued', 'loading', 'complete'];

/** The state as text, with the time it was written. */
export const serializeSession = (state: SessionState, now: number): string =>
  JSON.stringify({ version: SESSION_VERSION, dataVersion: DATA_VERSION, savedAt: now, state });

/**
 * The state from the text, or null when it is missing, broken or from another version.
 * A loading that was running comes back paused where it had got to: closing the tab must not
 * fast-forward it.
 */
export const restoreSession = (raw: string | null, now: number): SessionState | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SESSION_VERSION || !parsed.state) return null;
    const s = parsed.state as SessionState;
    if (!s.flightData || typeof s.flightData !== 'object' || !s.flightData.aircraft_type) return null;
    if (!s.config || typeof s.config !== 'object') return null;
    if (!s.plannedCargo || !Array.isArray(s.plannedCargo.ulds)) return { ...s, plannedCargo: null, flow: freshFlow(s.flow), loadingScript: null, manifestNumber: null };
    let flow = s.flow && PHASES.includes(s.flow.phase) ? s.flow : null;
    let script = s.loadingScript && s.loadingScript.plan && Array.isArray(s.loadingScript.events) ? s.loadingScript : null;
    if (!flow || (flow.phase !== 'planning' && !script)) { flow = freshFlow(flow); script = null; }
    if (flow.phase === 'loading') {
      const done = elapsedAt(flow, parsed.savedAt ?? now);
      flow = { ...flow, speed: 0, anchorAt: now, simBase: done };
    }
    return { ...s, flow, loadingScript: script, loadsheetEdition: flow.phase === 'planning' ? null : s.loadsheetEdition ?? null };
  } catch {
    return null;
  }
};

const freshFlow = (flow: Flow | null | undefined): Flow => ({ phase: 'planning', speed: flow?.speed ?? 10, anchorAt: 0, simBase: 0 });

export const loadSession = (now = Date.now()): SessionState | null => {
  try {
    return restoreSession(localStorage.getItem(STORAGE_KEY), now);
  } catch {
    return null;
  }
};

export const saveSession = (state: SessionState, now = Date.now()) => {
  try {
    if (!state.flightData) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, serializeSession(state, now));
  } catch {
    // private mode / quota: the session simply won't be kept
  }
};

export const clearSession = () => {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* nothing to clear */ }
};
