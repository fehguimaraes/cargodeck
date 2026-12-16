import React, { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Download, Loader2, AlertCircle } from 'lucide-react';
import FlightForm from './FlightForm';
import { fetchOfp } from './SimBriefImport';
import { fieldsFromFlight, fieldsFromImport, applyFields } from './FlightEdit';
import type { FlightFields } from './FlightEdit';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flight: any;
  /** is there a load that a different aircraft would discard? */
  hasLoad: boolean;
  /** route, aircraft and unit are fixed once the loading plan is issued; weights and fuel never are */
  planning: boolean;
  onSave: (flight: any) => void;
}

/** Edit every field of the flight. A SimBrief import only fills the form: nothing changes until Save. */
export default function FlightEditor({ open, onOpenChange, flight, hasLoad, planning, onSave }: Props) {
  const [fields, setFields] = useState<FlightFields>(() => fieldsFromFlight(flight));
  const [pilotId, setPilotId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (open) { setFields(fieldsFromFlight(flight)); setError(null); setFilled(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fetchLatest = async () => {
    setLoading(true); setError(null);
    try {
      const imported = await fetchOfp(pilotId.trim());
      setFields(current => {
        const next = fieldsFromImport(imported, current);
        // once the plan is issued the route, aircraft and unit stay as they are
        return planning ? next : { ...next, origin: current.origin, destination: current.destination, aircraft_type: current.aircraft_type, payload_unit: current.payload_unit };
      });
      setFilled(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const discards = hasLoad && fields.aircraft_type !== flight.aircraft_type;
  const valid = fields.origin.length >= 3 && fields.destination.length >= 3;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-700 max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">Edit flight</DialogTitle>
          <DialogDescription className="text-slate-400">
            Change any number the SimBrief plan gave, or fetch a new release to fill them in. The load stays as it is.
            {!planning && ' The loading plan is issued: route, aircraft and units are fixed; weights and fuel make a new Loadsheet edition.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-lg border border-slate-700 bg-slate-800/50 p-3">
          <Label htmlFor="edit-pilot" className="text-slate-300">SimBrief Pilot ID</Label>
          <div className="flex gap-2">
            <Input id="edit-pilot" value={pilotId} onChange={(e) => setPilotId(e.target.value)} placeholder="Pilot ID"
              className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500" />
            <Button type="button" onClick={fetchLatest} disabled={loading || !pilotId.trim()} className="bg-blue-600 hover:bg-blue-700 shrink-0">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
              Fetch latest OFP
            </Button>
          </div>
          {filled && <p className="text-xs text-emerald-400">The form is filled from the new OFP. Review it and save.</p>}
          {error && (
            <Alert variant="destructive" className="bg-red-900/50 border-red-700">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <FlightForm value={fields} onChange={setFields} lockIdentity={!planning} />

        {discards && (
          <Alert className="bg-amber-900/40 border-amber-700 text-amber-200">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>A different aircraft has different positions: saving discards the current load.</AlertDescription>
          </Alert>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white">Cancel</Button>
          <Button type="button" disabled={!valid} onClick={() => { onSave(applyFields(fields, flight)); onOpenChange(false); }} className="bg-blue-600 hover:bg-blue-700">
            {discards ? 'Save and discard load' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
