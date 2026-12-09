import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plane } from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';
import PositionMap from './PositionMap';

export default function AircraftDiagram({ cargoData, flightData = null, displayUnit = 'KG', editable = false, onMove = null, onSelect = null, enabledRules = null, loadStatus = null }) {
  if (!cargoData || !cargoData.sectionWeights) return null;

  const sections = cargoData.sectionWeights;

  const getUtilColor = (util) => {
    if (util >= 90) return 'bg-red-500';
    if (util >= 70) return 'bg-amber-500';
    if (util >= 40) return 'bg-green-500';
    return 'bg-blue-500';
  };

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2">
          <Plane className="w-5 h-5 text-blue-400" />
          Aircraft Load Distribution
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <PositionMap flightData={flightData} cargoData={cargoData} displayUnit={displayUnit} editable={editable} onMove={onMove} onSelect={onSelect} loadStatus={loadStatus} enabledRules={enabledRules} />
          
          {/* Legend */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
            {Object.entries(sections).map(([key, section]: [string, any]) => (
              <div key={key} className="bg-slate-800/50 rounded p-2 text-center">
                <div className={`w-3 h-3 rounded ${getUtilColor(section.utilization)} mx-auto mb-1`} />
                <p className="text-xs text-slate-400">{section.name}</p>
                <p className="text-sm font-mono font-bold text-white">
                  {formatWeight(
                    displayUnit === 'KG' ? section.weight : convertWeight(section.weight, 'KG', displayUnit),
                    displayUnit
                  )}
                </p>
                <p className="text-xs text-slate-500">{section.utilization}%</p>
              </div>
            ))}
          </div>
        </div>
        
        {/* Color Legend */}
        <div className="flex items-center justify-center gap-4 mt-4 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded bg-blue-500" /> 0-40%
          </span>
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded bg-green-500" /> 40-70%
          </span>
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded bg-amber-500" /> 70-90%
          </span>
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded bg-red-500" /> 90%+
          </span>
        </div>
      </CardContent>
    </Card>
  );
}