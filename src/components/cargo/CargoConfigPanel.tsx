import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Settings, Package, Shuffle, Building2 } from 'lucide-react';
import { CARGO_CATEGORIES } from './CargoCategories';

export default function CargoConfigPanel({ config, onChange }) {
  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-400" />
          Cargo Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Cargo Mode */}
        <div className="space-y-3">
          <Label className="text-slate-300 flex items-center gap-2">
            <Package className="w-4 h-4" />
            Cargo Type
          </Label>
          <RadioGroup
            value={config.cargoMode}
            onValueChange={(value) => onChange({ ...config, cargoMode: value })}
            className="grid grid-cols-2 gap-3"
          >
            <div className="flex items-center space-x-2 bg-slate-800/50 rounded-lg p-3 cursor-pointer hover:bg-slate-800 transition-colors">
              <RadioGroupItem value="mixed" id="mixed" className="border-blue-500 text-blue-500" />
              <Label htmlFor="mixed" className="text-slate-300 cursor-pointer flex items-center gap-2">
                <Shuffle className="w-4 h-4 text-blue-400" />
                Mixed Freight
              </Label>
            </div>
            <div className="flex items-center space-x-2 bg-slate-800/50 rounded-lg p-3 cursor-pointer hover:bg-slate-800 transition-colors">
              <RadioGroupItem value="single" id="single" className="border-blue-500 text-blue-500" />
              <Label htmlFor="single" className="text-slate-300 cursor-pointer flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-400" />
                Single Commodity
              </Label>
            </div>
          </RadioGroup>
        </div>

        {/* Category Selection (for single commodity) */}
        {config.cargoMode === 'single' && (
          <div className="space-y-2">
            <Label className="text-slate-300">Primary Category</Label>
            <Select
              value={config.primaryCategory}
              onValueChange={(value) => onChange({ ...config, primaryCategory: value })}
            >
              <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                {Object.entries(CARGO_CATEGORIES).map(([key, cat]) => (
                  <SelectItem 
                    key={key} 
                    value={key}
                    className="text-white hover:bg-slate-700 focus:bg-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-mono text-blue-400">{cat.code}</span>
                      {cat.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Unit Selection */}
        <div className="space-y-2">
          <Label className="text-slate-300">Weight Units</Label>
          <Select
            value={config.displayUnit}
            onValueChange={(value) => onChange({ ...config, displayUnit: value })}
          >
            <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="KG" className="text-white hover:bg-slate-700">Kilograms (KG)</SelectItem>
              <SelectItem value="LBS" className="text-white hover:bg-slate-700">Pounds (LBS)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Real World Companies Toggle */}
        <div className="flex items-center justify-between bg-slate-800/50 rounded-lg p-3">
          <div className="space-y-0.5">
            <Label className="text-slate-300 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Real-World Company Names
            </Label>
            <p className="text-xs text-slate-500">
              Use actual company names (simulation only)
            </p>
          </div>
          <Switch
            checked={config.useRealWorldCompanies}
            onCheckedChange={(checked) => onChange({ ...config, useRealWorldCompanies: checked })}
            className="data-[state=checked]:bg-blue-600"
          />
        </div>
      </CardContent>
    </Card>
  );
}