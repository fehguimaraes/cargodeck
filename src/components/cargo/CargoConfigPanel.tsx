import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Settings, Package, Shuffle, Building2, Weight, ChevronDown } from 'lucide-react';
import { CARGO_CATEGORIES } from './CargoCategories';
import { AUTO_LOAD_FACTOR } from './PayloadPlanner';
import { formatWeight } from './AircraftData';
import { parseSeed, DATA_VERSION } from './Random';

export default function CargoConfigPanel({ config, onChange, payloadPlan = null }) {
  const autoPercent = `${Math.round(AUTO_LOAD_FACTOR.min * 100)}-${Math.round(AUTO_LOAD_FACTOR.max * 100)}%`;
  const manualValue = parseFloat(config.manualPayload);
  const manualCapped = payloadPlan && manualValue > payloadPlan.ceiling;
  const seedText = (config.seed || '').trim();
  const parsedSeed = seedText ? parseSeed(seedText) : null;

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

        {/* Payload */}
        {payloadPlan && (
          <div className="space-y-3">
            <Label className="text-slate-300 flex items-center gap-2">
              <Weight className="w-4 h-4" />
              Payload
            </Label>
            <RadioGroup
              value={config.payloadMode}
              onValueChange={(value) => onChange({ ...config, payloadMode: value, manualPayload: '' })}
              className="grid grid-cols-2 gap-3"
            >
              <div className="flex items-center space-x-2 bg-slate-800/50 rounded-lg p-3 cursor-pointer hover:bg-slate-800 transition-colors">
                <RadioGroupItem value="auto" id="payload-auto" className="border-blue-500 text-blue-500" />
                <Label htmlFor="payload-auto" className="text-slate-300 cursor-pointer">
                  Auto <span className="text-xs text-slate-500">({autoPercent})</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2 bg-slate-800/50 rounded-lg p-3 cursor-pointer hover:bg-slate-800 transition-colors">
                <RadioGroupItem value="max" id="payload-max" className="border-blue-500 text-blue-500" />
                <Label htmlFor="payload-max" className="text-slate-300 cursor-pointer">Maximum</Label>
              </div>
            </RadioGroup>
            <p className="text-xs text-slate-500">
              Ceiling: {formatWeight(payloadPlan.ceiling, payloadPlan.unit)}. Auto loads a share of it.
              Weight comes from volume times density, so the generator picks denser commodities for a heavier target.
              It can still fall short near the ceiling, when the ULD positions are full before the weight is reached (a volume limited load).
            </p>

            <Collapsible>
              <CollapsibleTrigger className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200">
                <ChevronDown className="w-3 h-3" />
                Advanced: set the weight manually
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2 space-y-1">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="0"
                    value={config.manualPayload}
                    onChange={(e) => {
                      const value = e.target.value;
                      onChange({ ...config, manualPayload: value, payloadMode: parseFloat(value) > 0 ? 'manual' : 'auto' });
                    }}
                    placeholder={`Payload in ${payloadPlan.unit}`}
                    aria-label="Manual payload"
                    className="bg-slate-800 border-slate-600 text-white font-mono"
                  />
                  <span className="text-sm text-slate-400">{payloadPlan.unit}</span>
                </div>
                {manualCapped && (
                  <p className="text-xs text-amber-400">
                    Above the ceiling: it will be capped at {formatWeight(payloadPlan.ceiling, payloadPlan.unit)}.
                  </p>
                )}
              </CollapsibleContent>
            </Collapsible>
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

        {/* Seed */}
        <Collapsible>
          <CollapsibleTrigger className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200">
            <ChevronDown className="w-3 h-3" />
            Advanced: repeat a manifest with its seed
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 space-y-1">
            <Input
              value={config.seed || ''}
              onChange={(e) => onChange({ ...config, seed: e.target.value })}
              placeholder="e.g., CD1-7K3QX9AB (empty = new each time)"
              aria-label="Seed"
              className="bg-slate-800 border-slate-600 text-white font-mono uppercase"
            />
            <p className="text-xs text-slate-500">
              The same seed with the same flight and settings gives the same manifest. Manual edits and locked ULDs are not part of it.
            </p>
            {parsedSeed && !parsedSeed.valid && (
              <p className="text-xs text-red-400">Not a valid seed: expected something like CD{DATA_VERSION}-7K3QX9AB. A new one will be used.</p>
            )}
            {parsedSeed?.valid && parsedSeed.versionMismatch && (
              <p className="text-xs text-amber-400">
                This seed was made with data version {parsedSeed.version} (this is {DATA_VERSION}), so the manifest will differ from the original.
              </p>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Real World Companies Toggle */}
        <div className="flex items-center justify-between bg-slate-800/50 rounded-lg p-3">
          <div className="space-y-0.5">
            <Label className="text-slate-300 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Real-World Company Names
            </Label>
            <p className="text-xs text-slate-500">
              Real forwarders and carriers from each airport's country (simulation only)
            </p>
          </div>
          <Switch
            checked={config.useRealWorldCompanies}
            onCheckedChange={(checked) => onChange({ ...config, useRealWorldCompanies: checked })}
            className="data-[state=checked]:bg-blue-600"
          />
        </div>

        {/* Events while loading */}
        <div className="space-y-2">
          <Label className="text-slate-300">Loading events</Label>
          <p className="text-xs text-slate-500">
            Late cargo, offloads and reweighs can happen while the aircraft is being loaded
          </p>
          <Select
            value={config.loadingEvents || 'random'}
            onValueChange={(value) => onChange({ ...config, loadingEvents: value })}
          >
            <SelectTrigger className="bg-slate-800 border-slate-600 text-white" aria-label="Loading events">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="random" className="text-white hover:bg-slate-700">Random (none to three)</SelectItem>
              <SelectItem value="none" className="text-white hover:bg-slate-700">None</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}