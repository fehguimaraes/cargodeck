import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  AlertTriangle, AlertCircle, Info, CheckCircle2, 
  HelpCircle, ShieldCheck, ShieldAlert 
} from 'lucide-react';
import { VALIDATION_LEVELS } from './ValidationEngine';

const LEVEL_CONFIG = {
  [VALIDATION_LEVELS.ATTENTION]: {
    icon: AlertTriangle,
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/50',
    textColor: 'text-red-400',
    badgeColor: 'bg-red-500/20 text-red-400',
    label: 'Attention Required'
  },
  [VALIDATION_LEVELS.CAUTION]: {
    icon: AlertCircle,
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/50',
    textColor: 'text-amber-400',
    badgeColor: 'bg-amber-500/20 text-amber-400',
    label: 'Caution'
  },
  [VALIDATION_LEVELS.INFO]: {
    icon: Info,
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/50',
    textColor: 'text-blue-400',
    badgeColor: 'bg-blue-500/20 text-blue-400',
    label: 'Informational'
  }
};

export default function ValidationDisplay({ validationResults, compact = false }) {
  if (!validationResults) return null;
  
  const { warnings, errors, infos, isValid } = validationResults;
  const allIssues = [
    ...(warnings || []),
    ...(errors || []),
    ...(infos || [])
  ];

  if (allIssues.length === 0) {
    return (
      <div className="flex items-center gap-2 text-green-400 text-sm p-3 bg-green-500/10 rounded-lg border border-green-500/30">
        <CheckCircle2 className="w-4 h-4" />
        <span>No validation warnings - load plan is compliant</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {warnings.length > 0 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Badge className="bg-red-500/20 text-red-400">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  {warnings.length}
                </Badge>
              </TooltipTrigger>
              <TooltipContent className="bg-slate-800 border-slate-700 max-w-sm">
                <div className="space-y-1">
                  {warnings.map((w, i) => (
                    <p key={i} className="text-xs">{w.message}</p>
                  ))}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {errors.length > 0 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Badge className="bg-amber-500/20 text-amber-400">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  {errors.length}
                </Badge>
              </TooltipTrigger>
              <TooltipContent className="bg-slate-800 border-slate-700 max-w-sm">
                <div className="space-y-1">
                  {errors.map((e, i) => (
                    <p key={i} className="text-xs">{e.message}</p>
                  ))}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {infos.length > 0 && (
          <Badge className="bg-blue-500/20 text-blue-400">
            <Info className="w-3 h-3 mr-1" />
            {infos.length}
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            {isValid ? (
              <ShieldCheck className="w-5 h-5 text-green-400" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            )}
            Load Validation
          </span>
          <div className="flex items-center gap-2">
            {warnings.length > 0 && (
              <Badge className="bg-red-500/20 text-red-400">{warnings.length} Attention</Badge>
            )}
            {errors.length > 0 && (
              <Badge className="bg-amber-500/20 text-amber-400">{errors.length} Caution</Badge>
            )}
            {infos.length > 0 && (
              <Badge className="bg-blue-500/20 text-blue-400">{infos.length} Info</Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {allIssues.map((issue, index) => {
          const config = LEVEL_CONFIG[issue.level];
          const Icon = config.icon;
          
          return (
            <div 
              key={index}
              className={`${config.bgColor} ${config.borderColor} border rounded-lg p-3`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`w-4 h-4 ${config.textColor} flex-shrink-0 mt-0.5`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-sm font-medium ${config.textColor}`}>
                      {issue.ruleName}
                    </span>
                    <Badge variant="outline" className={`text-xs ${config.badgeColor} border-0`}>
                      {config.label}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-300">{issue.message}</p>
                  
                  {/* Explanation tooltip */}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger className="flex items-center gap-1 text-xs text-slate-500 mt-1 hover:text-slate-400">
                        <HelpCircle className="w-3 h-3" />
                        Why this warning?
                      </TooltipTrigger>
                      <TooltipContent className="bg-slate-800 border-slate-700 max-w-xs">
                        <p className="text-xs">{issue.explanation}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  
                  {/* Affected ULDs */}
                  {issue.affectedUlds?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {issue.affectedUlds.map(uldId => (
                        <Badge 
                          key={uldId} 
                          variant="outline" 
                          className="text-xs font-mono border-slate-600 text-slate-400"
                        >
                          {uldId}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}