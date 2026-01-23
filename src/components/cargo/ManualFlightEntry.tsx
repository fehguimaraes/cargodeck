import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PenLine, Plane } from 'lucide-react';
import { AIRCRAFT_CONFIGS } from './AircraftData';

export default function ManualFlightEntry({ onSubmit }) {
  const [formData, setFormData] = useState({
    flight_number: '',
    origin: '',
    destination: '',
    aircraft_type: 'B77F',
    total_payload: '',
    payload_unit: 'KG'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const config = AIRCRAFT_CONFIGS[formData.aircraft_type];
    
    onSubmit({
      ...formData,
      origin: formData.origin.toUpperCase(),
      destination: formData.destination.toUpperCase(),
      flight_number: formData.flight_number || `CGO${Math.floor(Math.random() * 9000 + 1000)}`,
      origin_name: '',
      destination_name: '',
      aircraft_name: config?.name || formData.aircraft_type,
      total_payload: parseFloat(formData.total_payload) || 0,
      route: '',
      flight_time: '',
      departure_time: ''
    });
  };

  const isValid = formData.origin.length >= 3 && 
                  formData.destination.length >= 3 && 
                  parseFloat(formData.total_payload) > 0;

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <PenLine className="w-5 h-5 text-blue-400" />
          Manual Entry
        </CardTitle>
        <CardDescription className="text-slate-400">
          Enter flight details manually without SimBrief
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Flight Number (optional) */}
          <div className="space-y-2">
            <Label htmlFor="flight_number" className="text-slate-300">Flight Number (optional)</Label>
            <Input
              id="flight_number"
              value={formData.flight_number}
              onChange={(e) => setFormData({ ...formData, flight_number: e.target.value.toUpperCase() })}
              placeholder="e.g., GTI8702"
              className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 font-mono"
              maxLength={10}
            />
          </div>

          {/* Origin / Destination */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="origin" className="text-slate-300">Origin (ICAO)</Label>
              <Input
                id="origin"
                value={formData.origin}
                onChange={(e) => setFormData({ ...formData, origin: e.target.value.toUpperCase() })}
                placeholder="KJFK"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 font-mono text-lg"
                maxLength={4}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="destination" className="text-slate-300">Destination (ICAO)</Label>
              <Input
                id="destination"
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value.toUpperCase() })}
                placeholder="EDDF"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 font-mono text-lg"
                maxLength={4}
                required
              />
            </div>
          </div>

          {/* Aircraft Type */}
          <div className="space-y-2">
            <Label className="text-slate-300">Aircraft Type</Label>
            <Select
              value={formData.aircraft_type}
              onValueChange={(value) => setFormData({ ...formData, aircraft_type: value })}
            >
              <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                {Object.entries(AIRCRAFT_CONFIGS).map(([code, config]) => (
                  <SelectItem 
                    key={code} 
                    value={code}
                    className="text-white hover:bg-slate-700 focus:bg-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-blue-400">{code}</span>
                      <span>{config.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Payload */}
          <div className="space-y-2">
            <Label className="text-slate-300">Total Payload</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={formData.total_payload}
                onChange={(e) => setFormData({ ...formData, total_payload: e.target.value })}
                placeholder="e.g., 85000"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 font-mono flex-1"
                min="0"
                required
              />
              <Select
                value={formData.payload_unit}
                onValueChange={(value) => setFormData({ ...formData, payload_unit: value })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-600 text-white w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="KG" className="text-white hover:bg-slate-700">KG</SelectItem>
                  <SelectItem value="LBS" className="text-white hover:bg-slate-700">LBS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-slate-500">
              Max: {AIRCRAFT_CONFIGS[formData.aircraft_type]?.maxPayload.toLocaleString()} KG
            </p>
          </div>

          <Button 
            type="submit"
            disabled={!isValid}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            <Plane className="w-4 h-4 mr-2" />
            Use This Flight
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}