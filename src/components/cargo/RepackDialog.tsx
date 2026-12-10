import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getAircraftConfig, ULD_TYPES } from './AircraftData';
import { planRepack, repackOptions, repackBlocker } from './Repack';

/** Move the contents of a ULD into a unit of another type (and position). */
export default function RepackDialog({ uld, ulds, aircraftType, operator = '', enabledRules = null, isOpen, onClose, onRepack }) {
  const config = getAircraftConfig(aircraftType);
  const blocker = uld ? repackBlocker(uld) : null;
  const options = useMemo(() => (uld ? repackOptions(ulds, uld, aircraftType, operator) : []), [uld, ulds, aircraftType, operator]);
  const types = [...new Set(options.map(o => o.type))];
  const [type, setType] = useState<string>('');
  const [target, setTarget] = useState<string>('');

  const chosenType = types.includes(type) ? type : types[0] || '';
  const places = options.filter(o => o.type === chosenType);
  const chosen = places.find(o => `${o.section}:${o.position}` === target) || places[0];
  const plan = useMemo(
    () => (uld && chosen ? planRepack(ulds, uld, chosen, aircraftType, enabledRules, operator) : null),
    [uld, ulds, chosen, aircraftType, enabledRules, operator]
  );

  if (!uld) return null;
  const spec = chosen ? ULD_TYPES[chosen.type] : null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="font-mono text-blue-400">{uld.uld_id}</span>
            <span className="text-slate-400 text-sm">Repack contents</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          <p className="text-slate-300">
            {uld.cargo_description} · {uld.weight} kg · {uld.volume_used} m³ · now in {uld.uld_type} at {uld.position} ({uld.section_name})
          </p>

          {blocker && <p role="alert" className="text-amber-400">Cannot repack: {blocker}.</p>}
          {!blocker && options.length === 0 && (
            <p role="alert" className="text-amber-400">No unit and position can take these contents right now (volume, weight, free positions).</p>
          )}

          {options.length > 0 && (
            <>
              <div className="space-y-1">
                <p className="text-xs text-slate-400">New unit type</p>
                <Select value={chosenType} onValueChange={(v) => { setType(v); setTarget(''); }}>
                  <SelectTrigger className="bg-slate-800 border-slate-600"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {types.map(t => <SelectItem key={t} value={t}>{ULD_TYPES[t].name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-slate-400">Position</p>
                <Select value={chosen ? `${chosen.section}:${chosen.position}` : ''} onValueChange={setTarget}>
                  <SelectTrigger className="bg-slate-800 border-slate-600"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {places.map(o => (
                      <SelectItem key={`${o.section}:${o.position}`} value={`${o.section}:${o.position}`}>
                        {config.sections[o.section].name} - {o.position}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {plan?.ok && spec && (
                <div className="rounded border border-slate-700 bg-slate-800/50 p-3 space-y-1">
                  <p>New unit: <span className="font-mono text-blue-400">{plan.newUld.uld_id}</span> ({spec.name})</p>
                  <p className="text-slate-300">
                    Tare {uld.tare_weight} to {spec.tare} kg, gross {plan.newUld.gross_weight} kg, volume used {uld.volume_used} of {spec.volume} m³
                  </p>
                  {plan.diff.resolved.length > 0 && (
                    <p className="text-green-400">Fixes: {plan.diff.resolved.map(i => i.message || i.ruleId).join('; ')}</p>
                  )}
                  {plan.diff.introduced.length > 0 && (
                    <p className="text-amber-400">New warnings: {plan.diff.introduced.map(i => i.message || i.ruleId).join('; ')}</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" className="border-slate-600 text-black" onClick={onClose}>Cancel</Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            disabled={!plan?.ok}
            onClick={() => { onRepack(uld.uld_id, plan!.newUld); onClose(); }}
          >
            Repack
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
