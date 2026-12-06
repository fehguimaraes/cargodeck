import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getAircraftConfig, convertWeight, formatWeight } from './AircraftData';
import { buildPositionMap, cellKind } from './PositionLayout';
import type { MapCell } from './PositionLayout';
import { partLabel } from './ShipmentInfo';

const KIND_STYLE: Record<string, string> = {
  empty: 'border border-dashed border-slate-600 bg-transparent text-slate-600',
  general: 'bg-blue-600/70 border border-blue-400 text-white',
  temp: 'bg-cyan-600/70 border border-cyan-300 text-white',
  animal: 'bg-green-600/70 border border-green-300 text-white',
  dg: 'bg-red-600/70 border border-red-300 text-white'
};

const LANE_STYLE = { top: 'row-start-1', bottom: 'row-start-2', both: 'row-span-2 row-start-1' };

function CellTip({ cell, unit }: { cell: MapCell; unit: string }) {
  const u = cell.uld;
  if (!u) return <p className="font-mono">{cell.position} - empty</p>;
  const w = (kg: number) => formatWeight(unit === 'KG' ? kg : convertWeight(kg, 'KG', unit), unit);
  return (
    <div className="font-mono space-y-0.5 max-w-xs">
      <p className="font-bold">{cell.position} - {u.uld_id} ({u.uld_type})</p>
      <p>{w(u.weight)} net, {w(u.gross_weight)} gross</p>
      <p>{u.cargo_description}{partLabel(u) ? ` (${partLabel(u)})` : ''}</p>
      <p>AWB {u.awb_number}</p>
      {u.temp_requirement && <p>Temp {u.temp_requirement}{u.active_cooling ? ' - active cooling' : ''}</p>}
      {u.category === 'live_animals' && <p>Live animals (AVI)</p>}
      {(u.dg_items || []).filter(d => d.notoc).map((d, i) => (
        <p key={i}>DG {d.un} cl {d.hazClass}{d.cao ? ' CAO' : ''}</p>
      ))}
    </div>
  );
}

export default function PositionMap({ flightData, cargoData, displayUnit = 'KG' }) {
  const config = getAircraftConfig(flightData?.aircraft_type);
  const sections = buildPositionMap(config, cargoData.ulds || []);
  return (
    <TooltipProvider delayDuration={100}>
      <div className="space-y-3" data-testid="position-map">
        {sections.map(section => (
          <div key={section.key}>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>{section.name}</span>
              <span>{section.occupied}/{section.total} positions</span>
            </div>
            <div className="overflow-x-auto pb-1">
              <div className="flex gap-1 w-max">
                {section.columns.map(column => (
                  <div key={column.row} className="flex flex-col items-center gap-0.5">
                    <div className="grid grid-rows-2 gap-0.5">
                      {column.cells.map(cell => (
                        <Tooltip key={cell.position}>
                          <TooltipTrigger asChild>
                            <div
                              data-position={cell.position}
                              data-state={cell.uld ? 'occupied' : 'empty'}
                              className={`${LANE_STYLE[cell.lane]} ${KIND_STYLE[cellKind(cell.uld)]} rounded-sm w-10 min-h-[22px] flex items-center justify-center text-[10px] font-mono cursor-default ${cell.lane === 'both' ? 'min-h-[46px]' : ''}`}
                            >
                              {cell.position}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="bg-slate-800 text-slate-100 border border-slate-600">
                            <CellTip cell={cell} unit={displayUnit} />
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 pt-1">
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm border border-dashed border-slate-600" /> Empty</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-blue-600/70" /> Cargo</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-cyan-600/70" /> Temp</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-green-600/70" /> Live animals</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-red-600/70" /> Dangerous goods</span>
          <span>FWD &larr; nose · R side top</span>
        </div>
      </div>
    </TooltipProvider>
  );
}
