import React from 'react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listedAircraft, formatWeight } from './AircraftData';
import { convertFields, NUMERIC_FIELDS } from './FlightEdit';
import type { FlightFields } from './FlightEdit';

const input = "bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 font-mono";

interface Props {
  value: FlightFields;
  onChange: (value: FlightFields) => void;
  /** route, aircraft and unit cannot change once the loading plan is issued */
  lockIdentity?: boolean;
}

const NUMBER_LABELS: Record<(typeof NUMERIC_FIELDS)[number], string> = {
  oew: 'Operating empty (OEW)', max_zfw: 'Max zero fuel (MZFW)', max_tow: 'Max takeoff (MTOW)', max_ldw: 'Max landing (MLW)',
  ramp: 'Block fuel (ramp)', taxi: 'Taxi fuel', trip: 'Trip burn'
};

/** The flight's fields: the same form for a new flight and for editing one. */
export default function FlightForm({ value, onChange, lockIdentity = false }: Props) {
  const set = (patch: Partial<FlightFields>) => onChange({ ...value, ...patch });
  const num = (key: (typeof NUMERIC_FIELDS)[number]) => (
    <div className="space-y-1" key={key}>
      <Label htmlFor={`ff-${key}`} className="text-xs text-slate-400">{NUMBER_LABELS[key]}</Label>
      <Input
        id={`ff-${key}`}
        inputMode="decimal"
        value={value[key]}
        onChange={(e) => set({ [key]: e.target.value.replace(/[^0-9.,]/g, '') } as Partial<FlightFields>)}
        placeholder="0"
        className={input}
      />
    </div>
  );
  const ramp = parseFloat(value.ramp) || 0, taxi = parseFloat(value.taxi) || 0, trip = parseFloat(value.trip) || 0;
  const takeoff = ramp > 0 ? Math.max(0, ramp - taxi) : 0;
  const landing = takeoff > 0 ? Math.max(0, takeoff - trip) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="flight_number" className="text-slate-300">Flight number (optional)</Label>
          <Input id="flight_number" value={value.flight_number} onChange={(e) => set({ flight_number: e.target.value.toUpperCase() })}
            placeholder="e.g., GTI8702" className={input} maxLength={10} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="registration" className="text-slate-300">Registration</Label>
          <Input id="registration" value={value.registration} onChange={(e) => set({ registration: e.target.value.toUpperCase() })}
            placeholder="N712GT" className={input} maxLength={8} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="origin" className="text-slate-300">Origin (ICAO)</Label>
          <Input id="origin" value={value.origin} onChange={(e) => set({ origin: e.target.value.toUpperCase() })}
            placeholder="KJFK" className={`${input} text-lg`} maxLength={4} required disabled={lockIdentity} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="destination" className="text-slate-300">Destination (ICAO)</Label>
          <Input id="destination" value={value.destination} onChange={(e) => set({ destination: e.target.value.toUpperCase() })}
            placeholder="EDDF" className={`${input} text-lg`} maxLength={4} required disabled={lockIdentity} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-slate-300">Aircraft type</Label>
          <Select value={value.aircraft_type} onValueChange={(v) => set({ aircraft_type: v })} disabled={lockIdentity}>
            <SelectTrigger className="bg-slate-800 border-slate-600 text-white"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              {listedAircraft().map(([code, config]) => (
                <SelectItem key={code} value={code} className="text-white hover:bg-slate-700 focus:bg-slate-700">
                  <span className="flex items-center gap-2"><span className="font-mono text-blue-400">{code}</span><span>{config.name}</span></span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="text-slate-300">Weight units</Label>
          <Select value={value.payload_unit} onValueChange={(v) => onChange(convertFields(value, v as 'KG' | 'LBS'))} disabled={lockIdentity}>
            <SelectTrigger className="bg-slate-800 border-slate-600 text-white"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="KG" className="text-white hover:bg-slate-700">Kilograms (KG)</SelectItem>
              <SelectItem value="LBS" className="text-white hover:bg-slate-700">Pounds (LBS)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-700 pt-3">
        <p className="text-sm font-medium text-slate-300">Weights and fuel ({value.payload_unit}) <span className="text-slate-500 font-normal">optional, needed for the Loadsheet</span></p>
        <div className="grid grid-cols-2 gap-3">
          {(['oew', 'max_zfw', 'max_tow', 'max_ldw', 'ramp', 'taxi', 'trip'] as const).map(num)}
        </div>
        <p className="text-xs text-slate-500">
          Takeoff fuel {formatWeight(takeoff, value.payload_unit)} (block - taxi), landing fuel {formatWeight(landing, value.payload_unit)} (takeoff - trip burn).
        </p>
      </div>
    </div>
  );
}
