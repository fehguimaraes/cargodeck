import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PenLine, Plane } from 'lucide-react';
import { AIRCRAFT_CONFIGS, convertWeight, formatWeight } from './AircraftData';
import FlightForm from './FlightForm';
import { applyFields, EMPTY_FIELDS } from './FlightEdit';
import type { FlightFields } from './FlightEdit';

export default function ManualFlightEntry({ onSubmit }) {
  const [fields, setFields] = useState<FlightFields>(EMPTY_FIELDS);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(applyFields(fields));
  };

  const isValid = fields.origin.length >= 3 && fields.destination.length >= 3;

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <PenLine className="w-5 h-5 text-blue-400" />
          Manual Entry
        </CardTitle>
        <CardDescription className="text-slate-400">
          Enter the flight by hand, without SimBrief. Weights and fuel are optional; you can edit them later.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FlightForm value={fields} onChange={setFields} />
          <p className="text-xs text-slate-500">
            CargoDeck decides how much to load from the weights, or from the aircraft maximum ({formatWeight(
              fields.payload_unit === 'KG'
                ? AIRCRAFT_CONFIGS[fields.aircraft_type]?.maxPayload
                : convertWeight(AIRCRAFT_CONFIGS[fields.aircraft_type]?.maxPayload || 0, 'KG', 'LBS'),
              fields.payload_unit
            )}); you can adjust it in Settings.
          </p>
          <Button type="submit" disabled={!isValid} className="w-full bg-blue-600 hover:bg-blue-700">
            <Plane className="w-4 h-4 mr-2" />
            Use This Flight
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
