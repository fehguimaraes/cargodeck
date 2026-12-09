import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Truck } from 'lucide-react';
import { SPEEDS, formatClock, stateAt } from './Loading';
import type { LoadingScript } from './Events';
import { totalAt } from './Events';
import { PHASE_LABEL } from './LoadingFlow';
import type { Flow } from './LoadingFlow';
import type { Lmc } from './Lmc';
import { epochToDate, utcClock } from './FlightFormat';

interface Props {
  flow: Flow;
  script: LoadingScript | null;
  /** simulated seconds of loading done */
  elapsed: number;
  /** the changes since the plan was issued, if any */
  lmc?: Lmc | null;
  unitCount: number;
  std?: unknown;
  hasCargo: boolean;
  onIssue: () => void;
  onRevoke: () => void;
  onBegin: () => void;
  onSpeed: (speed: number) => void;
  onReopen: () => void;
}

/** The stage of the load, with the controls for the next one and the progress of the loading. */
export default function LoadingPanel({ flow, script, elapsed, lmc, unitCount, std, hasCargo, onIssue, onRevoke, onBegin, onSpeed, onReopen }: Props) {
  if (!hasCargo) return null;
  const plan = script ? script.plan : null;
  const state = plan ? stateAt(plan, elapsed) : null;
  // what the ramp knows: the estimate moves when something happens, never before
  const total = script ? totalAt(script, elapsed) : 0;
  const done = state ? elapsed >= (plan as any).total : false;
  const fired = script ? script.events.filter(e => e.at <= elapsed) : [];
  const stdDate = epochToDate(std);
  const percent = state && total > 0 ? Math.min(100, Math.round((state.elapsed / total) * 100)) : 0;

  return (
    <Card className="bg-slate-900 border-slate-700" data-testid="loading-panel" data-phase={flow.phase}>
      <CardHeader className="pb-2">
        <CardTitle className="text-white flex items-center justify-between text-base">
          <span className="flex items-center gap-2"><Truck className="w-5 h-5 text-blue-400" />Ramp</span>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{PHASE_LABEL[flow.phase]}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {flow.phase === 'planning' && (
          <>
            <p className="text-slate-400">Plan the load and edit it as you like. When it is ready, issue the loading plan to the ramp: the plan is frozen and the loading can begin.</p>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={onIssue}>Issue loading plan</Button>
          </>
        )}

        {flow.phase === 'issued' && script && (
          <>
            <p className="text-slate-300">
              {unitCount} units to load, about <span className="font-mono">{formatClock(script.basePlan.total)}</span> of loading
              {stdDate ? <> · STD <span className="font-mono">{utcClock(stdDate)}Z</span></> : null}.
              Editing is locked.
            </p>
            <SpeedPicker speed={flow.speed} onSpeed={onSpeed} />
            <div className="flex gap-2">
              <Button className="bg-green-600 hover:bg-green-700" onClick={onBegin}>Begin loading</Button>
              <Button variant="outline" className="border-slate-600 text-black" onClick={onRevoke}>Back to planning</Button>
            </div>
          </>
        )}

        {(flow.phase === 'loading' || flow.phase === 'complete') && script && plan && state && (
          <>
            <div className="h-3 w-full rounded bg-slate-800 overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className={`h-full ${flow.phase === 'complete' ? 'bg-green-500' : 'bg-blue-500'} transition-all`} style={{ width: `${percent}%` }} />
            </div>
            <div className="flex flex-col gap-0.5 text-slate-300 text-xs font-mono">
              <span>{percent}% · {state.loaded}/{unitCount} units in place{state.loading > 0 ? ` · ${state.loading} loading` : ''}</span>
              <span>{flow.phase === 'complete' ? `done in ${formatClock(plan.total)}` : `${formatClock(state.elapsed)} / ${formatClock(total)} · ${flow.speed ? `${formatClock(Math.max(0, total - state.elapsed) / flow.speed)} left at ${flow.speed}x` : 'paused'}`}</span>
            </div>
            {flow.phase === 'loading' && (
              <div className="flex flex-wrap items-center gap-2">
                <SpeedPicker speed={flow.speed} onSpeed={onSpeed} />
                <Button size="sm" variant="outline" className="border-slate-600 text-black" onClick={() => onSpeed(0)} disabled={flow.speed === 0}>Pause</Button>
              </div>
            )}
            {fired.length > 0 && (
              <div className="space-y-1" data-testid="loading-events">
                <p className="text-xs text-slate-400">From the ramp</p>
                {[...fired].reverse().map(e => (
                  <div key={e.id} className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-slate-200">
                    <span className="font-mono text-amber-300">{formatClock(e.at)}</span>{' '}
                    <span className="font-semibold">{e.title}.</span> {e.detail}
                  </div>
                ))}
              </div>
            )}
            {lmc && (
              <div
                className={`rounded border p-2 text-xs ${lmc.releaseRequired ? 'border-red-500/60 bg-red-500/10 text-red-200' : 'border-slate-600 bg-slate-800 text-slate-200'}`}
                data-testid="lmc-status"
                data-release-required={lmc.releaseRequired}
              >
                <p className="font-semibold">{lmc.releaseRequired ? 'New release required' : 'LMC issued: no new release needed'}</p>
                {lmc.reasons.map(r => <p key={r}>{r.toLowerCase()}</p>)}
                {lmc.notocRevision && <p>Dangerous goods changed: revised NOTOC required.</p>}
                <p className="text-slate-400">See the LMC under Documents.</p>
              </div>
            )}
            {flow.phase === 'complete' && (
              <div className="space-y-2">
                <p className="text-green-400">All units are in place. The load is closed.</p>
                <Button variant="outline" className="border-slate-600 text-black" onClick={onReopen}>Back to planning</Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SpeedPicker({ speed, onSpeed }: { speed: number; onSpeed: (s: number) => void }) {
  return (
    <div className="flex items-center gap-1 text-xs text-slate-400">
      <span className="mr-1">Speed</span>
      {SPEEDS.map(s => (
        <button
          key={s}
          type="button"
          onClick={() => onSpeed(s)}
          className={`px-2 py-0.5 rounded border font-mono ${speed === s ? 'bg-blue-600 border-blue-500 text-white' : 'border-slate-600 text-slate-300 hover:bg-slate-800'}`}
        >
          {s}x
        </button>
      ))}
    </div>
  );
}
