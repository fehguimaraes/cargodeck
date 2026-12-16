import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plane, Download, AlertCircle, Loader2 } from 'lucide-react';
import { parseSimBriefData } from './SimBriefParser';

/** The latest OFP of a SimBrief pilot, parsed into flight data. Throws with a readable message. */
export const fetchOfp = async (pilotId: string) => {
  if (!pilotId) throw new Error('Please enter your SimBrief Pilot ID');
  const url = `https://www.simbrief.com/api/xml.fetcher.php?username=${encodeURIComponent(pilotId)}&json=1`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch SimBrief data');
  const data = await response.json();
  if (data.fetch?.status === 'Error') throw new Error(data.fetch.message || 'SimBrief returned an error');
  return parseSimBriefData(data);
};

export default function SimBriefImport({ onImport }) {
  const [pilotId, setPilotId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSimBrief = async () => {
    setLoading(true);
    setError(null);

    try {
      const flightData = await fetchOfp(pilotId);
      onImport(flightData);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
            <p className="text-xs text-slate-500">
              Tip: plan the flight with the heaviest payload you want to carry. Fuel is calculated for it,
              and CargoDeck never loads more than the plan covers.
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