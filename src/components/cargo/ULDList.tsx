import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Package, ChevronDown, Thermometer, AlertTriangle, 
  Building2, MapPin, FileText, Battery 
} from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';
import { CARGO_CATEGORIES } from './CargoCategories';
import { partLabel } from './ShipmentInfo';

export default function ULDList({ ulds, displayUnit = 'KG', groupBySection = true }) {
  const [expandedUlds, setExpandedUlds] = useState(new Set());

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

  // Group ULDs by section if requested
  const groupedUlds: { [key: string]: typeof ulds } = groupBySection
    ? ulds.reduce((acc, uld) => {
        const section = uld.section_name || 'Other';
        if (!acc[section]) acc[section] = [];
        acc[section].push(uld);
        return acc;
      }, {} as { [key: string]: typeof ulds })
    : { 'All Units': ulds };

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-400" />
            ULD Details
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
            {sectionUlds.map((uld) => (
              <ULDItem
                key={uld.uld_id}
                uld={uld}
                displayUnit={displayUnit}
                isExpanded={expandedUlds.has(uld.uld_id)}
                onToggle={() => toggleExpand(uld.uld_id)}
              />
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ULDItem({ uld, displayUnit, isExpanded, onToggle }) {
  const displayWeight = displayUnit === 'KG' 
    ? uld.weight 
    : convertWeight(uld.weight, 'KG', displayUnit);

  const catData = CARGO_CATEGORIES[uld.category];

  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle}>
      <CollapsibleTrigger asChild>
        <div className="bg-slate-800/50 rounded-lg p-3 cursor-pointer hover:bg-slate-800 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-slate-700 rounded px-2 py-1">
                <span className="text-xs font-mono text-blue-400">{uld.uld_id}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-white">{uld.cargo_description}</p>
                <p className="text-xs text-slate-500">{uld.uld_type_name} • {uld.position}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Indicators */}
              <div className="flex items-center gap-1">
                {uld.temp_controlled && (
                  <Thermometer className="w-4 h-4 text-cyan-400" />
                )}
                {uld.hazmat && (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
                {uld.lithium_battery && (
                  <Battery className="w-4 h-4 text-yellow-400" />
                )}
              </div>
              <div className="text-right">
                <p className="text-sm font-mono font-bold text-white">
                  {formatWeight(displayWeight, displayUnit)}
                </p>
                <p className="text-xs text-slate-500">{uld.category_code}</p>
              </div>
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
          
          {/* Temperature Advisory */}
          {uld.temp_controlled && (
            <div className="bg-cyan-900/30 border border-cyan-800 rounded p-2">
              <div className="flex items-center gap-2 text-xs text-cyan-400 mb-1">
                <Thermometer className="w-3 h-3" />
                TEMPERATURE REQUIREMENT
              </div>
              <p className="text-sm text-cyan-100 font-mono">{uld.temp_requirement}</p>
              {uld.temp_advisory && (
                <p className="text-xs text-cyan-300 mt-1">{uld.temp_advisory}</p>
              )}
            </div>
          )}
          
          {/* Hazmat Warning */}
          {uld.hazmat && (
            <div className="bg-amber-900/30 border border-amber-800 rounded p-2">
              <div className="flex items-center gap-2 text-xs text-amber-400">
                <AlertTriangle className="w-3 h-3" />
                DANGEROUS GOODS - NOTOC REQUIRED
              </div>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}