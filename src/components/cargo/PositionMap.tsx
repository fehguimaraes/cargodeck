import React, { useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useSensor, useSensors, useDraggable, useDroppable } from '@dnd-kit/core';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getAircraftConfig, convertWeight, formatWeight } from './AircraftData';
import { buildPositionMap, cellKind, planDrop } from './PositionLayout';
import type { DropPlan } from './PositionLayout';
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

const VERDICT_STYLE = {
  move: 'ring-2 ring-green-400',
  swap: 'ring-2 ring-amber-400',
  invalid: 'opacity-30',
  same: 'ring-2 ring-slate-300'
};

function Cell({ sectionKey, cell, unit, editable, dragging, verdict, onSelect, status }: any) {
  const id = `${sectionKey}:${cell.position}`;
  const drag = useDraggable({ id, disabled: !editable || !cell.uld || cell.uld.locked });
  const drop = useDroppable({ id });
  const setRef = (node) => { drag.setNodeRef(node); drop.setNodeRef(node); };
  const canDrag = editable && cell.uld && !cell.uld.locked;
  const style = `${LANE_STYLE[cell.lane]} ${KIND_STYLE[cellKind(cell.uld)]} rounded-sm w-10 min-h-[22px] flex items-center justify-center text-[10px] font-mono ${cell.lane === 'both' ? 'min-h-[46px]' : ''}`
    + ` ${canDrag ? 'cursor-grab touch-none' : 'cursor-default'}`
    + (drag.isDragging ? ' opacity-40' : '')
    + (status === 'pending' ? ' opacity-40 grayscale' : status === 'loading' ? ' ring-2 ring-amber-400 animate-pulse' : '')
    + (dragging && verdict ? ` ${VERDICT_STYLE[verdict.verdict]}` : '')
    + (drop.isOver && verdict && verdict.verdict !== 'invalid' && verdict.verdict !== 'same' ? ' brightness-125' : '');
  const node = (
    <div ref={setRef} {...(canDrag ? { ...drag.listeners, ...drag.attributes } : {})}
      onClick={() => { if (editable && cell.uld && !dragging && onSelect) onSelect(cell.uld); }}
      data-position={cell.position} data-section={sectionKey} data-state={cell.uld ? 'occupied' : 'empty'} data-load={status || undefined} className={style}>
      {cell.position}{status === 'loaded' ? ' \u2713' : ''}
    </div>
  );
  return (
    <Tooltip open={dragging ? (drop.isOver && verdict?.verdict === 'invalid' ? true : false) : undefined}>
      <TooltipTrigger asChild>{node}</TooltipTrigger>
      <TooltipContent className="bg-slate-800 text-slate-100 border border-slate-600">
        {dragging && verdict
          ? <p className="font-mono max-w-xs">{verdict.verdict === 'invalid' ? `Not allowed: ${verdict.reason}` : verdict.verdict === 'swap' ? 'Swap' : 'Move here'}</p>
          : <CellTip cell={cell} unit={unit} />}
      </TooltipContent>
    </Tooltip>
  );
}

export default function PositionMap({ flightData, cargoData, displayUnit = 'KG', editable = false, onMove = null, onSelect = null, enabledRules = null, loadStatus = null }) {
  const config = getAircraftConfig(flightData?.aircraft_type);
  const ulds = cargoData.ulds || [];
  const sections = buildPositionMap(config, ulds);
  const [active, setActive] = useState<any>(null);
  const [verdicts, setVerdicts] = useState<Record<string, DropPlan>>({});
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const find = (id: string) => {
    const [section, position] = String(id).split(':');
    return ulds.find(u => u.section === section && u.position === position) || null;
  };

  const onStart = (event) => {
    const uld = find(event.active.id);
    if (!uld) return;
    setNotice(null);
    setActive(uld);
    const next: Record<string, DropPlan> = {};
    for (const s of sections) for (const c of s.columns.flatMap(col => col.cells)) {
      next[`${s.key}:${c.position}`] = planDrop(ulds, uld, s.key, c.position, flightData.aircraft_type, enabledRules);
    }
    setVerdicts(next);
  };

  const onEnd = (event) => {
    const uld = active;
    const verdict = event.over ? verdicts[event.over.id] : null;
    setActive(null);
    setVerdicts({});
    if (!uld || !verdict || verdict.verdict === 'same') return;
    const [section, position] = String(event.over.id).split(':');
    if (verdict.verdict === 'invalid') {
      setNotice({ ok: false, text: `Cannot move ${uld.uld_id} to ${position}: ${verdict.reason}` });
      return;
    }
    onMove && onMove(verdict.plan.updates);
    const introduced = verdict.plan.diff.introduced.map(i => i.message || i.ruleId);
    setNotice({
      ok: true,
      text: `${verdict.verdict === 'swap' ? 'Swapped' : 'Moved'} ${uld.uld_id} to ${position}.${introduced.length ? ` New warnings: ${introduced.join('; ')}` : ''}`
    });
  };

  return (
    <TooltipProvider delayDuration={100}>
      <DndContext sensors={sensors} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => { setActive(null); setVerdicts({}); }}>
      <div className="space-y-3" data-testid="position-map">
        {editable && <p className="text-xs text-slate-400">Drag a ULD onto a position to move it, or onto another ULD to swap. Green: allowed, amber: swap, dimmed: not allowed. Click a ULD to repack its contents into another unit.</p>}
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
                        <Cell key={cell.position} sectionKey={section.key} cell={cell} unit={displayUnit}
                          editable={editable} onSelect={onSelect} status={cell.uld && loadStatus ? loadStatus[cell.uld.uld_id] : undefined} dragging={!!active} verdict={verdicts[`${section.key}:${cell.position}`]} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
        {notice && (
          <p role="status" className={`text-xs rounded px-2 py-1 ${notice.ok ? 'bg-green-900/40 text-green-300' : 'bg-red-900/40 text-red-300'}`}>{notice.text}</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 pt-1">
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm border border-dashed border-slate-600" /> Empty</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-blue-600/70" /> Cargo</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-cyan-600/70" /> Temp</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-green-600/70" /> Live animals</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded-sm bg-red-600/70" /> Dangerous goods</span>
          {loadStatus && <span>Loaded &#10003; · loading (pulsing) · pending (dimmed)</span>}
          <span>FWD &larr; nose · R side top</span>
        </div>
      </div>
      <DragOverlay>
        {active ? <div className="bg-slate-100 text-slate-900 text-[10px] font-mono rounded px-2 py-1 shadow-lg">{active.uld_id}</div> : null}
      </DragOverlay>
      </DndContext>
    </TooltipProvider>
  );
}
