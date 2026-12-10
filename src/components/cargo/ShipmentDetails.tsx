import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Building2, MapPin, FileText, Package, 
  Thermometer, AlertTriangle, Truck 
} from 'lucide-react';
import { formatWeight, convertWeight } from './AircraftData';
import { CARGO_CATEGORIES } from './CargoCategories';
import { partLabel } from './ShipmentInfo';
import DgLines from './DgLines';

export default function ShipmentDetails({ uld, displayUnit = 'KG' }) {
  if (!uld) return null;

  const displayWeight = displayUnit === 'KG' 
    ? uld.weight 
    : convertWeight(uld.weight, 'KG', displayUnit);

  const catData = CARGO_CATEGORIES[uld.category];

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-400" />
            Shipment Details
          </CardTitle>
          <Badge variant="outline" className="border-blue-500 text-blue-400 font-mono">
            {uld.uld_id}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* AWB and Basic Info */}
        <div className="bg-slate-800/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400">
              <FileText className="w-4 h-4" />
              <span className="text-sm">Air Waybill</span>
            </div>
            <span className="font-mono text-white font-bold">{uld.awb_number}</span>
          </div>
          {partLabel(uld) && (
            <p className="text-xs text-slate-400">
              Part {partLabel(uld)} of this shipment: {uld.shipment_weight?.toLocaleString()} kg in total across {uld.shipment_parts} ULDs.
            </p>
          )}
          
          <Separator className="bg-slate-700" />
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500 text-xs">ULD Type</p>
              <p className="text-white">{uld.uld_type_name}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Position</p>
              <p className="text-white font-mono">{uld.position} ({uld.section_name})</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Net Weight</p>
              <p className="text-white font-mono">{formatWeight(displayWeight, displayUnit)}</p>
            </div>
            {uld.volume > 0 && (
              <div>
                <p className="text-slate-500 text-xs">Volume</p>
                <p className="text-white font-mono">
                  {uld.volume} m³ <span className="text-slate-400">· {Math.round(uld.weight / uld.volume)} kg/m³</span>
                </p>
              </div>
            )}
            <div>
              <p className="text-slate-500 text-xs">Category</p>
              <p className="text-white">{uld.category_name}</p>
            </div>
          </div>
        </div>

        {/* Cargo Description */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <Truck className="w-4 h-4" />
            <span className="text-sm">Cargo Contents</span>
          </div>
          <p className="text-white">{uld.cargo_description}</p>
        </div>

        {/* Shipper */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-slate-400 mb-3">
            <Building2 className="w-4 h-4" />
            <span className="text-sm">Shipper</span>
          </div>
          <div className="space-y-1">
            <p className="text-white font-medium">{uld.shipper?.name}</p>
            <p className="text-slate-400 text-sm">{uld.shipper?.type}</p>
            <p className="text-slate-500 text-sm flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {uld.shipper?.city}, {uld.shipper?.country}
            </p>
          </div>
        </div>

        {/* Consignee */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <div className="flex items-center gap-2 text-slate-400 mb-3">
            <Building2 className="w-4 h-4" />
            <span className="text-sm">Consignee</span>
          </div>
          <div className="space-y-1">
            <p className="text-white font-medium">{uld.consignee?.name}</p>
            <p className="text-slate-400 text-sm">{uld.consignee?.type}</p>
            <p className="text-slate-500 text-sm flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {uld.consignee?.city}, {uld.consignee?.country}
            </p>
          </div>
        </div>

        {/* Special Handling */}
        {(uld.temp_controlled || uld.hazmat || uld.lithium_battery || uld.dg_items?.length > 0) && (
          <div className="space-y-2">
            {uld.temp_controlled && (
              <div className="bg-cyan-900/30 border border-cyan-800 rounded-lg p-4">
                <div className="flex items-center gap-2 text-cyan-400 mb-2">
                  <Thermometer className="w-4 h-4" />
                  <span className="text-sm font-medium">Temperature Controlled</span>
                </div>
                <p className="text-cyan-100 font-mono text-lg">{uld.temp_requirement}</p>
                {uld.temp_advisory && (
                  <p className="text-cyan-300 text-sm mt-2">{uld.temp_advisory}</p>
                )}
              </div>
            )}
            
            {uld.dg_items?.length > 0 ? <DgLines lines={uld.dg_items} /> : uld.hazmat && (
              <div className="bg-amber-900/30 border border-amber-800 rounded-lg p-4 text-sm text-amber-400">Dangerous Goods - NOTOC Required</div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}