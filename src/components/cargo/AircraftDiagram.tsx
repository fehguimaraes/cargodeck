import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plane } from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';

export default function AircraftDiagram({ cargoData, displayUnit = 'KG' }) {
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
        {/* Simplified top-down aircraft view */}
        <div className="relative">
          {/* Aircraft outline - top-down view */}
          <svg viewBox="0 0 400 180" className="w-full h-auto">
            {/* Fuselage */}
            <path
              d="M 30 90 Q 15 90 15 90 L 30 78 L 360 78 L 360 102 L 30 102 Q 15 90 30 78 Z"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
            />
            
            {/* Nose cone */}
            <path
              d="M 30 78 Q 5 90 30 102"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
            />
            
            {/* Tail fin (vertical stabilizer) */}
            <path
              d="M 360 78 L 385 65 L 390 65 L 390 115 L 385 115 L 360 102"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
            />
            
            {/* Wings - swept back properly */}
            <path
              d="M 120 78 L 180 20 L 220 20 L 180 78"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
            />
            <path
              d="M 120 102 L 180 160 L 220 160 L 180 102"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
            />
            
            {/* Horizontal Stabilizer - swept back */}
            <path
              d="M 350 78 L 375 55 L 390 55 L 370 78"
              fill="none"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d="M 350 102 L 375 125 L 390 125 L 370 102"
              fill="none"
              stroke="#475569"
              strokeWidth="1.5"
            />
            
            {/* Cargo Sections */}
            {/* Forward Hold */}
            <rect
              x="70"
              y="78"
              width="60"
              height="24"
              rx="2"
              className={`${getUtilColor(sections.forwardHold?.utilization || 0)} opacity-60`}
            />
            <text x="100" y="93" textAnchor="middle" className="fill-white text-xs font-medium">
              FWD
            </text>
            
            {/* Main Deck */}
            <rect
              x="140"
              y="78"
              width="140"
              height="24"
              rx="2"
              className={`${getUtilColor(sections.mainDeck?.utilization || 0)} opacity-60`}
            />
            <text x="210" y="93" textAnchor="middle" className="fill-white text-xs font-medium">
              MAIN DECK
            </text>
            
            {/* Aft Hold */}
            <rect
              x="290"
              y="78"
              width="50"
              height="24"
              rx="2"
              className={`${getUtilColor(sections.aftHold?.utilization || 0)} opacity-60`}
            />
            <text x="315" y="93" textAnchor="middle" className="fill-white text-xs font-medium">
              AFT
            </text>
            
            {/* Bulk */}
            {sections.bulk && (
              <>
                <rect
                  x="345"
                  y="82"
                  width="20"
                  height="16"
                  rx="2"
                  className={`${getUtilColor(sections.bulk?.utilization || 0)} opacity-60`}
                />
                <text x="355" y="93" textAnchor="middle" className="fill-white text-[8px] font-medium">
                  BLK
                </text>
              </>
            )}
          </svg>
          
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