import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Package, ChevronDown, Thermometer, AlertTriangle, 
  Building2, MapPin, FileText, Battery, Pencil, Lock,
  Bird, Gem, Weight, HelpCircle, PackageOpen
} from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';
import ULDEditor from './ULDEditor';
import { SPECIAL_FLAGS } from './ValidationEngine';
import { partLabel } from './ShipmentInfo';
import DgLines from './DgLines';

const FLAG_ICONS = {
  DG: AlertTriangle,
  TEMP: Thermometer,
  HEAVY: Weight,
  AVI: Bird,
  VAL: Gem,
  PER: Thermometer
};

export default function EditableULDList({ 
  ulds, 
  displayUnit = 'KG', 
  groupBySection = true,
  onUldUpdate,
  aircraftType,
  editMode = false,
  onRepackRequest = null,
  enabledRules = null
}) {
  const [expandedUlds, setExpandedUlds] = useState(new Set());
  const [editingUld, setEditingUld] = useState(null);

  if (!ulds || ulds.length === 0) return null;

  const toggleExpand = (uldId) => {
    const newSet = new Set(expandedUlds);
    if (newSet.has(uldId)) {
      newSet.delete(uldId);
    } else {
      newSet.add(uldId);
    }
    setExpandedUlds(newSet);
  };

  const handleEdit = (uld, e) => {
    e.stopPropagation();
    setEditingUld(uld);
  };

  // `updated` is an array: the edited ULD plus the one it swapped places with, if any
  const handleSaveUld = (updated) => {
    if (onUldUpdate) {
      onUldUpdate(updated);
    }
  };

  // Group ULDs by section if requested
  const groupedUlds = groupBySection
    ? ulds.reduce((acc, uld) => {
        const section = uld.section_name || 'Other';
        if (!acc[section]) acc[section] = [];
        acc[section].push(uld);
        return acc;
      }, {})
    : { 'All Units': ulds };

  return (
    <>
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-white flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-400" />
              ULD Details
              {editMode && (
                <Badge className="bg-blue-500/20 text-blue-400 ml-2">
                  <Pencil className="w-3 h-3 mr-1" />
                  Edit Mode
                </Badge>
              )}
            </span>
            <Badge variant="outline" className="border-slate-600 text-slate-400">
              {ulds.length} units
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
          {Object.entries(groupedUlds).map(([sectionName, sectionUlds]) => (
            <div key={sectionName} className="space-y-2">
              <h3 className="text-sm font-medium text-slate-400 sticky top-0 bg-slate-900 py-1">
                {sectionName}
              </h3>
              {(sectionUlds as any[]).map((uld) => (
                <EditableULDItem
                  key={uld.uld_id}
                  uld={uld}
                  displayUnit={displayUnit}
                  isExpanded={expandedUlds.has(uld.uld_id)}
                  onToggle={() => toggleExpand(uld.uld_id)}
                  onEdit={(e) => handleEdit(uld, e)}
                  onRepack={onRepackRequest ? (e) => { e.stopPropagation(); onRepackRequest(uld); } : null}
                  editMode={editMode}
                />
              ))}
            </div>
          ))}
        </CardContent>
      </Card>

      {editingUld && (
        <ULDEditor
          uld={editingUld}
          isOpen={!!editingUld}
          onClose={() => setEditingUld(null)}
          onSave={handleSaveUld}
          aircraftType={aircraftType}
          ulds={ulds}
          enabledRules={enabledRules}
        />
      )}
    </>
  );
}

function EditableULDItem({ uld, displayUnit, isExpanded, onToggle, onEdit, onRepack = null, editMode }) {
  const displayWeight = displayUnit === 'KG' 
    ? uld.weight 
    : convertWeight(uld.weight, 'KG', displayUnit);

  // Combine original flags with category-based flags
  const allFlags = [
    ...(uld.flags || []),
    ...(uld.hazmat ? ['DG'] : []),
    ...(uld.temp_controlled ? ['TEMP'] : []),
    ...(uld.weight > 5000 ? ['HEAVY'] : []),
    ...(uld.category === 'live_animals' ? ['AVI'] : [])
  ].filter((v, i, a) => a.indexOf(v) === i); // dedupe

  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle}>
      <CollapsibleTrigger asChild>
        <div className={`bg-slate-800/50 rounded-lg p-3 cursor-pointer hover:bg-slate-800 transition-colors ${uld.locked ? 'ring-1 ring-amber-500/50' : ''}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-slate-700 rounded px-2 py-1 flex items-center gap-1">
                {uld.locked && <Lock className="w-3 h-3 text-amber-400" />}
                <span className="text-xs font-mono text-blue-400">{uld.uld_id}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-white">{uld.cargo_description}</p>
                <p className="text-xs text-slate-500">{uld.uld_type_name} • {uld.position}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Flag Indicators */}
              <div className="flex items-center gap-1">
                {allFlags.map(flag => {
                  const Icon = FLAG_ICONS[flag];
                  const flagData = SPECIAL_FLAGS[flag];
                  if (!Icon) return null;
                  return (
                    <TooltipProvider key={flag}>
                      <Tooltip>
                        <TooltipTrigger>
                          <Icon className={`w-4 h-4 text-${flagData?.color || 'slate'}-400`} />
                        </TooltipTrigger>
                        <TooltipContent className="bg-slate-800 border-slate-700">
                          <p>{flagData?.name || flag}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </div>
              
              <div className="text-right">
                <p className="text-sm font-mono font-bold text-white">
                  {formatWeight(displayWeight, displayUnit)}
                </p>
                <p className="text-xs text-slate-500">{uld.category_code}</p>
              </div>
              
              {editMode && onRepack && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-slate-400 hover:text-white"
                  title="Repack contents into another unit"
                  aria-label="Repack"
                  onClick={onRepack}
                >
                  <PackageOpen className="w-4 h-4" />
                </Button>
              )}
              {editMode && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-slate-400 hover:text-white"
                  onClick={onEdit}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              )}
              
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
            </div>
          </div>
        </div>
      </CollapsibleTrigger>
      
      <CollapsibleContent>
        <div className="bg-slate-800/30 rounded-b-lg px-4 py-3 space-y-3 border-t border-slate-700">
          {/* AWB */}
          <div className="flex items-center gap-2 text-sm">
            <FileText className="w-4 h-4 text-slate-500" />
            <span className="text-slate-400">AWB:</span>
            <span className="font-mono text-white">{uld.awb_number}</span>
            {partLabel(uld) && <span className="text-xs text-slate-500">part {partLabel(uld)} of this shipment</span>}
          </div>
          
          {/* Shipper */}
          <div className="bg-slate-800/50 rounded p-2 space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Building2 className="w-3 h-3" />
              SHIPPER
            </div>
            <p className="text-sm font-medium text-white">{uld.shipper?.name}</p>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {uld.shipper?.city}, {uld.shipper?.country}
            </p>
          </div>
          
          {/* Consignee */}
          <div className="bg-slate-800/50 rounded p-2 space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Building2 className="w-3 h-3" />
              CONSIGNEE
            </div>
            <p className="text-sm font-medium text-white">{uld.consignee?.name}</p>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {uld.consignee?.city}, {uld.consignee?.country}
            </p>
          </div>
          
          {/* Temperature Advisory with Tooltip */}
          {uld.temp_controlled && (
            <div className="bg-cyan-900/30 border border-cyan-800 rounded p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-cyan-400 mb-1">
                  <Thermometer className="w-3 h-3" />
                  TEMPERATURE REQUIREMENT
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <HelpCircle className="w-4 h-4 text-cyan-500" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 border-slate-700 max-w-xs">
                      <p className="text-xs">Temperature-controlled cargo requires continuous monitoring. Excursions may compromise product integrity. Verify cold chain documentation before loading.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <p className="text-sm text-cyan-100 font-mono">{uld.temp_requirement}</p>
              {uld.temp_advisory && (
                <p className="text-xs text-cyan-300 mt-1">{uld.temp_advisory}</p>
              )}
            </div>
          )}
          
          {/* Dangerous goods */}
          {uld.dg_items?.length > 0 && <DgLines lines={uld.dg_items} />}
          {uld.hazmat && !(uld.dg_items?.length > 0) && (
            <div className="bg-amber-900/30 border border-amber-800 rounded p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-amber-400">
                  <AlertTriangle className="w-3 h-3" />
                  DANGEROUS GOODS - NOTOC REQUIRED
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <HelpCircle className="w-4 h-4 text-amber-500" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-slate-800 border-slate-700 max-w-xs">
                      <p className="text-xs">Dangerous goods require NOTOC (Notification to Captain). Captain must acknowledge DG load before departure. Segregation rules apply.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          )}

          {/* Active Flags Display */}
          {allFlags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-2">
              {allFlags.map(flag => {
                const flagData = SPECIAL_FLAGS[flag];
                return (
                  <Badge 
                    key={flag}
                    variant="outline"
                    className={`text-xs bg-${flagData?.color || 'slate'}-500/10 text-${flagData?.color || 'slate'}-400 border-${flagData?.color || 'slate'}-500/50`}
                  >
                    {flagData?.name || flag}
                  </Badge>
                );
              })}
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}