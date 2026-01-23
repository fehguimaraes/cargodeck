import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plane, Download, AlertCircle, Loader2 } from 'lucide-react';

export default function SimBriefImport({ onImport }) {
  const [pilotId, setPilotId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSimBrief = async () => {
    setLoading(true);
    setError(null);

    try {
      if (!pilotId) throw new Error('Please enter your SimBrief Pilot ID');
      const url = `https://www.simbrief.com/api/xml.fetcher.php?username=${pilotId}&json=1`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch SimBrief data');
      
      const data = await response.json();
      
      if (data.fetch?.status === 'Error') {
        throw new Error(data.fetch.message || 'SimBrief returned an error');
      }

      // Parse SimBrief data
      const flightData = parseSimBriefData(data);
      onImport(flightData);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const parseSimBriefData = (data) => {
    const general = data.general || {};
    const origin = data.origin || {};
    const destination = data.destination || {};
    const aircraft = data.aircraft || {};
    const weights = data.weights || {};
    const times = data.times || {};
    const navlog = data.navlog || {};

    // Detect unit from SimBrief
    const unitsRaw = data.params?.units || 'kgs';
    const payloadUnit = unitsRaw.toLowerCase().includes('lb') ? 'LBS' : 'KG';

    // Get payload - SimBrief uses 'payload' in weights
    let totalPayload = parseFloat(weights.payload) || 0;
    
    // If payload is 0, estimate from cargo
    if (totalPayload === 0) {
      totalPayload = parseFloat(weights.cargo) || 15000;
    }

    // Build route string
    let routeString = '';
    if (navlog.fix && Array.isArray(navlog.fix)) {
      routeString = navlog.fix.map(f => f.ident).join(' ');
    } else {
      routeString = general.route || '';
    }

    return {
      simbrief_ofp_id: general.ofp_id || '',
      flight_number: general.flight_number || `${general.icao_airline || 'GTI'}${Math.floor(Math.random() * 9000 + 1000)}`,
      origin: origin.icao_code || '',
      origin_name: origin.name || '',
      destination: destination.icao_code || '',
      destination_name: destination.name || '',
      aircraft_type: aircraft.icaocode || 'B77F',
      aircraft_name: aircraft.name || 'Boeing 777F',
      total_payload: totalPayload,
      payload_unit: payloadUnit,
      route: routeString,
      flight_time: times.est_time_enroute || '',
      departure_time: times.sched_out || '',
      cruise_altitude: general.initial_altitude || '',
      cost_index: general.costindex || '',
      raw_data: data
    };
  };

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Plane className="w-5 h-5 text-blue-400" />
          SimBrief Import
        </CardTitle>
        <CardDescription className="text-slate-400">
          Import flight data from SimBrief to generate cargo manifest
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pilotId" className="text-slate-300">SimBrief Pilot ID</Label>
            <Input
              id="pilotId"
              type="text"
              value={pilotId}
              onChange={(e) => setPilotId(e.target.value)}
              placeholder="Enter your Pilot ID"
              className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
            />
            <p className="text-xs text-slate-500">
              Find your Pilot ID in SimBrief Account Settings
            </p>
          </div>
          <Button 
            onClick={fetchSimBrief}
            disabled={loading || !pilotId}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Fetching...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Fetch Latest OFP
              </>
            )}
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mt-4 bg-red-900/50 border-red-700">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}