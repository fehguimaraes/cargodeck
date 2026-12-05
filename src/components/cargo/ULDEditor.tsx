import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Lock, Unlock, AlertTriangle, Thermometer, Weight, 
  Bird, Gem, Info, HelpCircle, ArrowLeftRight, CheckCircle2, XCircle
} from 'lucide-react';
import { SPECIAL_FLAGS } from './ValidationEngine';
import { getAircraftConfig } from './AircraftData';
import { getSlotOptions, getSectionOptions, pickDefaultPosition, planMove } from './MoveEngine';
import { partLabel, otherParts } from './ShipmentInfo';

const FLAG_ICONS = {
  DG: AlertTriangle,
  TEMP: Thermometer,
  HEAVY: Weight,
  AVI: Bird,
  VAL: Gem,
  HUM: Info,
  PER: Thermometer
};

const FLAG_COLORS = {
  DG: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
  TEMP: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
  HEAVY: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
  AVI: 'bg-green-500/20 text-green-400 border-green-500/50',
  VAL: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
  HUM: 'bg-slate-500/20 text-slate-400 border-slate-500/50',
  PER: 'bg-blue-500/20 text-blue-400 border-blue-500/50'
};

export default function ULDEditor({ 
  uld, 
  isOpen, 
  onClose, 
  onSave,
  aircraftType,
  ulds = [],
  enabledRules = null
}) {
  const [editedUld, setEditedUld] = useState({ ...uld, flags: uld.flags || [] });
  const config = getAircraftConfig(aircraftType);
  
  const handleFlagToggle = (flagCode) => {
    const flags = editedUld.flags || [];
    if (flags.includes(flagCode)) {
      setEditedUld({ ...editedUld, flags: flags.filter(f => f !== flagCode) });
    } else {
      setEditedUld({ ...editedUld, flags: [...flags, flagCode] });
    }
  };

  // HEAVY follows the weight automatically
  const withAutoFlags = (u) => {
    const flags = u.flags || [];
    if (u.weight > 5000 && !flags.includes('HEAVY')) return { ...u, flags: [...flags, 'HEAVY'] };
    if (u.weight <= 5000 && flags.includes('HEAVY')) return { ...u, flags: flags.filter(f => f !== 'HEAVY') };
    return u;
  };

  // What would happen if we saved right now (swap, new warnings, CG...)
  const plan = useMemo(
    () => planMove(ulds, withAutoFlags(editedUld), aircraftType, enabledRules),
    [ulds, editedUld, aircraftType, enabledRules]
  );

  // The ULD as it is being edited, for slot availability (weight may have changed)
  const moving = { ...uld, weight: editedUld.weight };
  const sectionOptions = getSectionOptions(moving, config);
  const slotOptions = getSlotOptions(moving, editedUld.section, ulds, config);

  const handleSave = () => {
    if (!plan.ok) return;
    onSave(plan.updates);
    onClose();
  };

  const handleSectionChange = (newSection) => {
    const section = config?.sections?.[newSection];
    setEditedUld({ 
      ...editedUld, 
      section: newSection, 
      section_name: section?.name || newSection,
      position: pickDefaultPosition(moving, newSection, ulds, config) || editedUld.position
    });
  };

  const slotChanged = editedUld.section !== uld.section || editedUld.position !== uld.position;
  const planDiff = plan.ok ? plan.diff : null;
  const cgChanged = plan.ok && plan.before.cgPosition !== plan.after.cgPosition;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="font-mono text-blue-400">{uld.uld_id}</span>
            <span className="text-slate-400 text-sm">Edit ULD</span>
            {editedUld.locked && (
              <Badge variant="outline" className="border-amber-500 text-amber-400">
                <Lock className="w-3 h-3 mr-1" /> Locked
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Weight */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label className="text-slate-300">Weight (KG)</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <HelpCircle className="w-4 h-4 text-slate-500" />
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-800 border-slate-700">
                    <p>Net cargo weight excluding ULD tare weight</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <Input
              type="number"
              value={editedUld.weight}
              onChange={(e) => setEditedUld({ ...editedUld, weight: parseInt(e.target.value) || 0 })}
              className="bg-slate-800 border-slate-600 font-mono"
              min="0"
            />
          </div>

          {/* Cargo Description */}
          <div className="space-y-2">
            <Label className="text-slate-300">Cargo Description</Label>
            <Textarea
              value={editedUld.cargo_description}
              onChange={(e) => setEditedUld({ ...editedUld, cargo_description: e.target.value })}
              className="bg-slate-800 border-slate-600 h-20"
              placeholder="Describe cargo contents..."
            />
          </div>

          {/* Section & Position */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-slate-300">Section</Label>
              <Select
                value={editedUld.section}
                onValueChange={handleSectionChange}
              >
                <SelectTrigger className="bg-slate-800 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {sectionOptions.map(section => (
                    <SelectItem
                      key={section.key}
                      value={section.key}
                      disabled={!section.available && section.key !== uld.section}
                      className="text-white"
                    >
                      <span>{section.name}</span>
                      {!section.available && (
                        <span className="block text-xs text-slate-500">{section.reason}</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Position</Label>
              <Select
                value={editedUld.position}
                onValueChange={(pos) => setEditedUld({ ...editedUld, position: pos })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {slotOptions.map(opt => (
                    <SelectItem
                      key={opt.position}
                      value={opt.position}
                      disabled={!opt.available}
                      className="text-white font-mono"
                    >
                      <span>{opt.position}</span>
                      <span className="ml-2 text-xs font-sans text-slate-400">
                        {opt.isCurrent
                          ? '(current)'
                          : opt.occupant
                            ? `swap with ${opt.occupant.uld_id}`
                            : 'free'}
                      </span>
                      {!opt.available && opt.reason && (
                        <span className="block text-xs font-sans text-slate-500">{opt.reason}</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Same shipment, other ULDs */}
          {otherParts(ulds, uld).length > 0 && (
            <p className="text-xs text-slate-400 p-3 rounded-lg bg-slate-800/50 border border-slate-700" data-testid="shipment-parts">
              Part {partLabel(uld)} of shipment <span className="font-mono">{uld.awb_number}</span>. Other parts:{' '}
              {otherParts(ulds, uld).map(u => `${u.uld_id} at ${u.position} (${u.section_name})`).join(', ')}
            </p>
          )}

          {/* Move preview */}
          {!plan.ok && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-red-300" role="alert">
              <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{plan.error}</span>
            </div>
          )}
          {plan.ok && (slotChanged || planDiff.resolved.length > 0 || planDiff.introduced.length > 0) && (
            <div className="space-y-2 p-3 rounded-lg bg-slate-800/50 border border-slate-700 text-sm" data-testid="move-preview">
              <p className="text-xs uppercase tracking-wide text-slate-500">Effect of this change</p>
              {plan.swapped && (
                <div className="flex items-center gap-2 text-slate-300">
                  <ArrowLeftRight className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>
                    <span className="font-mono">{plan.swapped.uld_id}</span> moves to{' '}
                    <span className="font-mono">{plan.swapped.position}</span> ({plan.swapped.section_name})
                  </span>
                </div>
              )}
              {planDiff.resolved.map(issue => (
                <div key={`r-${issue.ruleId}`} className="flex items-start gap-2 text-green-400">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Resolves: {issue.ruleName}</span>
                </div>
              ))}
              {planDiff.introduced.map(issue => (
                <div key={`i-${issue.ruleId}`} className="flex items-start gap-2 text-red-400">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>New: {issue.message}</span>
                </div>
              ))}
              {planDiff.remaining.length > 0 && (
                <p className="text-slate-400">
                  Still open: {planDiff.remaining.map(i => i.ruleName).join(', ')}
                </p>
              )}
              {cgChanged && (
                <p className="text-slate-400">
                  CG: <span className="font-mono">{plan.before.cgPosition}%</span> →{' '}
                  <span className="font-mono">{plan.after.cgPosition}%</span> MAC
                </p>
              )}
              {planDiff.resolved.length === 0 && planDiff.introduced.length === 0 && planDiff.remaining.length === 0 && !cgChanged && !plan.swapped && (
                <p className="text-slate-400">No change to warnings.</p>
              )}
            </div>
          )}

          {/* Special Flags */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label className="text-slate-300">Special Handling Flags</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <HelpCircle className="w-4 h-4 text-slate-500" />
                  </TooltipTrigger>
                  <TooltipContent className="bg-slate-800 border-slate-700 max-w-xs">
                    <p className="text-xs">Toggle flags to indicate special handling requirements. These affect validation and documentation.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SPECIAL_FLAGS).map(([code, flag]) => {
                const Icon = FLAG_ICONS[code];
                const isActive = editedUld.flags?.includes(code);
                return (
                  <TooltipProvider key={code}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleFlagToggle(code)}
                          className={`${isActive ? FLAG_COLORS[code] : 'border-slate-600 text-slate-500'} transition-colors`}
                        >
                          {Icon && <Icon className="w-3 h-3 mr-1" />}
                          {code}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 border-slate-700">
                        <p>{flag.name}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                );
              })}
            </div>
          </div>

          {/* Lock Toggle */}
          <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-2">
              {editedUld.locked ? <Lock className="w-4 h-4 text-amber-400" /> : <Unlock className="w-4 h-4 text-slate-400" />}
              <div>
                <Label className="text-slate-300">Lock ULD</Label>
                <p className="text-xs text-slate-500">Preserve during regeneration</p>
              </div>
            </div>
            <Switch
              checked={editedUld.locked || false}
              onCheckedChange={(checked) => setEditedUld({ ...editedUld, locked: checked })}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} className="border-slate-600">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!plan.ok} className="bg-blue-600 hover:bg-blue-700">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}