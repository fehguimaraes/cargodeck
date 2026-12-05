import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plane, MapPin, Clock, Weight, Route } from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';
import { FACTOR_LABELS } from './PayloadPlanner';
import { resolveRoute } from './RouteProfiles';

export default function FlightInfoCard({ flightData, displayUnit = 'KG' }) {
  if (!flightData) return null;

  const plan = flightData.payload_plan;
  const route = resolveRoute(flightData.origin, flightData.destination);
  const ceiling = plan ? plan.ceiling : flightData.total_payload;
  const planUnit = plan ? plan.unit : flightData.payload_unit;
  const payloadDisplay = displayUnit === planUnit ? ceiling : convertWeight(ceiling, planUnit, displayUnit);

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Plane className="w-5 h-5 text-blue-400" />
            Flight {flightData.flight_number}
          </CardTitle>
          <Badge variant="outline" className="border-blue-500 text-blue-400">
            {flightData.aircraft_type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Route */}
        <div className="flex items-center justify-between bg-slate-800/50 rounded-lg p-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-white font-mono">{flightData.origin}</p>
            <p className="text-xs text-slate-400 mt-1 truncate max-w-[120px]">{flightData.origin_name}</p>
          </div>
          <div className="flex-1 mx-4 relative">
            <div className="border-t-2 border-dashed border-slate-600"></div>
            <Plane className="w-5 h-5 text-blue-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 bg-slate-800" />
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-white font-mono">{flightData.destination}</p>
            <p className="text-xs text-slate-400 mt-1 truncate max-w-[120px]">{flightData.destination_name}</p>
          </div>
        </div>

        {/* What this route tends to carry */}
        <p className="text-xs text-slate-400 bg-slate-800/50 rounded-lg p-3">
          {route.summary
            ? <>Route profile: <span className="text-slate-200">{route.summary}</span>. Cargo mix follows the route.</>
            : <>Airport codes not recognised: cargo mix is not route-specific and region-bound commodities are left out.</>}
        </p>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Weight className="w-3 h-3" />
              MAX PAYLOAD
            </div>
            <p className="text-lg font-bold text-white font-mono">
              {formatWeight(payloadDisplay, displayUnit)}
            </p>
            {plan && (
              <p className="text-xs text-slate-500 mt-1">limited by {FACTOR_LABELS[plan.limiting]}</p>
            )}
          </div>
          
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Plane className="w-3 h-3" />
              AIRCRAFT
            </div>
            <p className="text-lg font-bold text-white truncate">
              {flightData.aircraft_name || flightData.aircraft_type}
            </p>
          </div>
          
          {flightData.flight_time && (
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                <Clock className="w-3 h-3" />
                FLIGHT TIME
              </div>
              <p className="text-lg font-bold text-white font-mono">
                {formatFlightTime(flightData.flight_time)}
              </p>
            </div>
          )}
          
          {flightData.cruise_altitude && (
            <div className="bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
                <Route className="w-3 h-3" />
                CRUISE
              </div>
              <p className="text-lg font-bold text-white font-mono">
                FL{flightData.cruise_altitude.toString().replace(/^0+/, '')}
              </p>
            </div>
          )}
        </div>

        {/* Route String */}
        {flightData.route && (
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Route className="w-3 h-3" />
              ROUTE
            </div>
            <p className="text-xs text-slate-300 font-mono break-all line-clamp-2">
              {flightData.route}
            </p>
          </div>
        )}

        {/* Notes about the payload ceiling (plan vs weight limits) */}
        {plan?.messages?.map((message, i) => (
          <p
            key={i}
            className={`text-xs rounded-lg p-3 ${message.level === 'warning' ? 'bg-amber-500/10 text-amber-300' : 'bg-slate-800/50 text-slate-400'}`}
          >
            {message.text}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

function formatFlightTime(timeStr) {
  if (!timeStr) return '--:--';
  // SimBrief returns time in seconds or as HH:MM format
  if (typeof timeStr === 'number' || !timeStr.includes(':')) {
    const totalSeconds = parseInt(timeStr);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }
  return timeStr;
}