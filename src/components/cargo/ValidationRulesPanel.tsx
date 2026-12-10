import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ShieldCheck } from 'lucide-react';
import { getValidationRules, getDefaultEnabledRules, VALIDATION_LEVELS } from './ValidationEngine';

const LEVEL_BADGES = {
  [VALIDATION_LEVELS.ATTENTION]: { label: 'Attention', className: 'bg-red-500/20 text-red-400' },
  [VALIDATION_LEVELS.CAUTION]: { label: 'Caution', className: 'bg-amber-500/20 text-amber-400' },
  [VALIDATION_LEVELS.INFO]: { label: 'Info', className: 'bg-blue-500/20 text-blue-400' }
};

export default function ValidationRulesPanel({ enabledRules, onChange }) {
  const rules = getValidationRules();
  const defaults = getDefaultEnabledRules();
  const isDefault = rules.every(rule => !!enabledRules[rule.id] === defaults[rule.id]);

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center justify-between">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            Validation Rules
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={isDefault}
            onClick={() => onChange({ ...defaults })}
            className="border-slate-600 text-slate-300"
          >
            Reset to defaults
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {rules.map(rule => {
          const badge = LEVEL_BADGES[rule.level];
          return (
            <div key={rule.id} className="flex items-start justify-between gap-4 p-3 bg-slate-800/50 rounded-lg">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Label htmlFor={`rule-${rule.id}`} className="text-slate-200 cursor-pointer">{rule.name}</Label>
                  {badge && <Badge className={badge.className}>{badge.label}</Badge>}
                </div>
                <p className="text-xs text-slate-500">{rule.description}</p>
              </div>
              <Switch
                id={`rule-${rule.id}`}
                checked={!!enabledRules[rule.id]}
                onCheckedChange={(checked) => onChange({ ...enabledRules, [rule.id]: checked })}
              />
            </div>
          );
        })}
        <p className="text-xs text-slate-500 pt-1">
          CG position and section weight limits are always checked and cannot be turned off.
        </p>
      </CardContent>
    </Card>
  );
}
