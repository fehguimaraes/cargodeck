import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  Sparkles, Package, Settings2, X
} from 'lucide-react';
import { SCENARIOS, PRESETS } from './ScenarioGenerator';
import { CARGO_CATEGORIES } from './CargoCategories';

export default function ScenarioSelector({ 
  selectedScenario, 
  selectedPreset,
  onScenarioChange, 
  onPresetChange,
  onClear
}) {
  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            Scenario & Presets
          </span>
          {(selectedScenario || selectedPreset) && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClear}
              className="text-slate-400 hover:text-white h-7"
            >
              <X className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Presets */}
        <div>
          <h3 className="text-sm font-medium text-slate-400 mb-3 flex items-center gap-2">
            <Settings2 className="w-4 h-4" />
            Quick Presets
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(PRESETS).map(([id, preset]) => (
              <Button
                key={id}
                variant="outline"
                size="sm"
                onClick={() => onPresetChange(id)}
                className={`justify-start h-auto py-2 px-3 ${
                  selectedPreset === id 
                    ? 'border-blue-500 bg-blue-500/10 text-blue-400' 
                    : 'border-slate-600 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <span className="text-lg mr-2">{preset.icon}</span>
                <span className="text-xs truncate">{preset.name}</span>
              </Button>
            ))}
          </div>
        </div>

        <Separator className="bg-slate-700" />

        {/* Scenarios */}
        <div>
          <h3 className="text-sm font-medium text-slate-400 mb-3 flex items-center gap-2">
            <Package className="w-4 h-4" />
            Flight Scenario
          </h3>
          <RadioGroup 
            value={selectedScenario || ''} 
            onValueChange={onScenarioChange}
            className="space-y-2"
          >
            {Object.entries(SCENARIOS).map(([id, scenario]) => (
              <div 
                key={id}
                className={`flex items-start space-x-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  selectedScenario === id
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-slate-700 hover:border-slate-600 hover:bg-slate-800/50'
                }`}
                onClick={() => onScenarioChange(id)}
              >
                <RadioGroupItem value={id} id={id} className="mt-0.5 border-blue-500 text-blue-500" />
                <div className="flex-1">
                  <Label 
                    htmlFor={id} 
                    className="text-sm font-medium text-white cursor-pointer flex items-center gap-2"
                  >
                    <span className="text-lg">{scenario.icon}</span>
                    {scenario.name}
                  </Label>
                  <p className="text-xs text-slate-500 mt-1">{scenario.description}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Mix: {scenario.cargoCategories.map(c => CARGO_CATEGORIES[c]?.name || c).join(', ')}
                  </p>
                  {scenario.flags?.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {scenario.flags.map(flag => (
                        <Badge 
                          key={flag} 
                          variant="outline" 
                          className="text-xs border-slate-600 text-slate-400"
                        >
                          {flag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  );
}