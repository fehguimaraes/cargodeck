import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Gauge, Scale, AlertTriangle, CheckCircle } from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';

export default function PayloadUtilization({ cargoData, displayUnit = 'KG' }) {
  if (!cargoData) return null;

  const { totalWeight, aircraftMaxPayload, payloadUtilization, cgPosition, cgRange, cgTarget, sectionWeights, cgSource, cgMeasured, targetWeight, targetReached, volumeUtilization, volumeUsed, volumeCapacity, averageDensity } = cargoData;

  const displayTotalWeight = displayUnit === 'KG' 
    ? totalWeight 
    : convertWeight(totalWeight, 'KG', displayUnit);

  const displayMaxPayload = displayUnit === 'KG'
    ? aircraftMaxPayload
    : convertWeight(aircraftMaxPayload, 'KG', displayUnit);

  // CG status
  const cgInRange = cgPosition >= cgRange.forward && cgPosition <= cgRange.aft;
  const cgNearTarget = Math.abs(cgPosition - cgTarget) <= 3;

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2">
          <Gauge className="w-5 h-5 text-blue-400" />
          Load Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Payload */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Total Cargo Weight</span>
            <span className="text-white font-mono font-bold">
              {formatWeight(displayTotalWeight, displayUnit)}
            </span>
          </div>
          <Progress 
            value={payloadUtilization} 
            className="h-3 bg-slate-700"
          />
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {payloadUtilization}% of {formatWeight(displayMaxPayload, displayUnit)}
            </span>
            <span className={payloadUtilization > 95 ? 'text-amber-400' : 'text-green-400'}>
              {payloadUtilization > 95 ? 'Near Max' : 'Within Limits'}
            </span>
          </div>
        </div>

        {/* Volume: what the load is made of, against what the positions can hold */}
        {volumeCapacity > 0 && (
          <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Volume</span>
              <span className="text-white font-mono">
                {volumeUsed} / {volumeCapacity} m³ ({volumeUtilization}%)
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Average density</span>
              <span className="text-slate-300 font-mono">{averageDensity} kg/m³</span>
            </div>
            {targetReached === false && (
              <p className="text-xs text-amber-400">
                Volume limited: the positions are full at {formatWeight(displayTotalWeight, displayUnit)}, short of the{' '}
                {formatWeight(displayUnit === 'KG' ? targetWeight : convertWeight(targetWeight, 'KG', displayUnit), displayUnit)} asked for.
                The cargo on this route is too light, or this aircraft's position layout is a simplified one, to carry more.
              </p>
            )}
          </div>
        )}

        {/* CG Position */}
        <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-sm flex items-center gap-2">
              <Scale className="w-4 h-4" />
              CG at ZFW
            </span>
            {cgInRange ? (
              <CheckCircle className="w-4 h-4 text-green-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            )}
          </div>
          
          {/* CG Visual */}
          <div className="relative h-6 bg-slate-700 rounded">
            <div 
              className="absolute top-0 bottom-0 bg-green-600/30 rounded"
              style={{
                left: `${((cgRange.forward - 10) / 40) * 100}%`,
                right: `${100 - ((cgRange.aft - 10) / 40) * 100}%`
              }}
            />
            <div 
              className="absolute top-0 bottom-0 w-0.5 bg-green-500"
              style={{ left: `${((cgTarget - 10) / 40) * 100}%` }}
            />
            <div 
              className={`absolute top-1 bottom-1 w-3 rounded ${cgInRange ? 'bg-blue-500' : 'bg-amber-500'}`}
              style={{ left: `calc(${((cgPosition - 10) / 40) * 100}% - 6px)` }}
            />
          </div>
          
          <div className="flex justify-between text-xs text-slate-500 font-mono">
            <span>{cgRange.forward}% MAC</span>
            <span className="text-green-400">Target: {cgTarget}%</span>
            <span>{cgRange.aft}% MAC</span>
          </div>
          
          <p className="text-xs text-slate-500 mt-1">
            ZFW CG: <span className="text-white font-mono">{cgPosition}% MAC</span>
            {!cgInRange && <span className="text-amber-400 ml-2">• Review load distribution</span>}
          </p>
          {cgSource && (
            <p className={`text-[11px] ${cgMeasured ? 'text-slate-500' : 'text-amber-500/80'}`}>{cgSource}. Limits and target are approximate.</p>
          )}
        </div>

        {/* Section Breakdown */}
        <div className="space-y-2">
          <span className="text-slate-400 text-sm">Deck Utilization</span>
          {Object.entries(sectionWeights).map(([key, section]) => {
            const sectionData = section as { name: string; weight: number; maxWeight: number; utilization: number };
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{sectionData.name}</span>
                  <span className="text-white font-mono">
                    {formatWeight(displayUnit === 'KG' ? sectionData.weight : convertWeight(sectionData.weight, 'KG', displayUnit), displayUnit)}
                  </span>
                </div>
                <Progress 
                  value={sectionData.utilization} 
                  className="h-1.5 bg-slate-700"
                />
                <div className="text-xs text-slate-500 text-right">
                  {sectionData.utilization}%
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}