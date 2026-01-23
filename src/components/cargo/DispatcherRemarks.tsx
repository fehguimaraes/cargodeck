import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  MessageSquare, Thermometer, AlertTriangle, 
  Battery, Weight, Info 
} from 'lucide-react';

export default function DispatcherRemarks({ cargoData }) {
  if (!cargoData) return null;

  const { remarks, specialCargo, notocRequired } = cargoData;

  const getRemarkIcon = (remark) => {
    if (remark.includes('TEMP')) return <Thermometer className="w-4 h-4 text-cyan-400" />;
    if (remark.includes('DGR')) return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    if (remark.includes('LITHIUM')) return <Battery className="w-4 h-4 text-yellow-400" />;
    if (remark.includes('HEAVY')) return <Weight className="w-4 h-4 text-orange-400" />;
    return <Info className="w-4 h-4 text-blue-400" />;
  };

  const getRemarkStyle = (remark) => {
    if (remark.includes('TEMP')) return 'border-cyan-800 bg-cyan-900/20';
    if (remark.includes('DGR')) return 'border-amber-800 bg-amber-900/20';
    if (remark.includes('LITHIUM')) return 'border-yellow-800 bg-yellow-900/20';
    if (remark.includes('HEAVY')) return 'border-orange-800 bg-orange-900/20';
    return 'border-slate-700 bg-slate-800/20';
  };

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-400" />
          Dispatcher Remarks
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {notocRequired && (
          <Alert className="bg-red-900/30 border-red-800">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <AlertDescription className="text-red-200">
              <strong>NOTOC REQUIRED</strong> - This flight contains dangerous goods or special cargo requiring Notice to Captain
            </AlertDescription>
          </Alert>
        )}
        
        {remarks.map((remark, index) => (
          <div 
            key={index}
            className={`flex items-start gap-3 p-3 rounded-lg border ${getRemarkStyle(remark)}`}
          >
            {getRemarkIcon(remark)}
            <p className="text-sm text-slate-300">{remark}</p>
          </div>
        ))}

        {/* Special Cargo Summary */}
        {specialCargo && specialCargo.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-700">
            <h4 className="text-sm font-medium text-slate-400 mb-2">Special Cargo ({specialCargo.length} items)</h4>
            <div className="space-y-2">
              {specialCargo.map((item, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between bg-slate-800/50 rounded p-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-blue-400">{item.uld_id}</span>
                    <span className="text-slate-300">{item.cargo_description}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.temp_controlled && (
                      <span className="text-xs text-cyan-400 flex items-center gap-1">
                        <Thermometer className="w-3 h-3" />
                        {item.temp_requirement}
                      </span>
                    )}
                    {item.hazmat && (
                      <span className="text-xs text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        DGR
                      </span>
                    )}
                    {item.lithium_battery && (
                      <span className="text-xs text-yellow-400 flex items-center gap-1">
                        <Battery className="w-3 h-3" />
                        Li-Ion
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}