// Cargo validation and constraint engine

import { areUldsAdjacent } from './Adjacency';
import { segregationConflict, needsAccess, SEGREGATION_NOTE } from './DangerousGoods';
import type { DgLine } from './DangerousGoods';

export const VALIDATION_LEVELS = {
  INFO: 'info',
  CAUTION: 'caution',
  ATTENTION: 'attention'
};

export const SPECIAL_FLAGS = {
  DG: { code: 'DG', name: 'Dangerous Goods', color: 'amber' },
  TEMP: { code: 'TEMP', name: 'Temperature Controlled', color: 'cyan' },
  HEAVY: { code: 'HEAVY', name: 'Heavy Cargo (>5000kg)', color: 'orange' },
  AVI: { code: 'AVI', name: 'Live Animals', color: 'green' },
  VAL: { code: 'VAL', name: 'Valuable Cargo', color: 'purple' },
  HUM: { code: 'HUM', name: 'Human Remains', color: 'slate' },
  PER: { code: 'PER', name: 'Perishable', color: 'blue' }
};

// Validation rules configuration
const RULES = {
  dgInBulk: {
    id: 'dgInBulk',
    name: 'DG in Bulk Hold',
    description: 'Dangerous goods should not be loaded in bulk cargo compartment',
    level: VALIDATION_LEVELS.ATTENTION,
    configurable: true,
    defaultEnabled: true,
    check: (ulds) => {
      const violations = ulds.filter(u => 
        (u.hazmat || u.flags?.includes('DG')) && u.section === 'bulk'
      );
      return violations.length > 0 ? {
        failed: true,
        message: `DG cargo in bulk hold: ${violations.map(u => u.uld_id).join(', ')}`,
        affectedUlds: violations.map(u => u.uld_id)
      } : { failed: false };
    }
  },
  caoAccess: {
    id: 'caoAccess',
    name: 'CAO Access',
    description: 'Cargo Aircraft Only packages must be loaded where the crew can see and reach them: on a freighter, the main deck. Class 3 packing group III without a subsidiary risk, Division 6.1 and 6.2, Class 7 and Class 9 are exempt. A lower hold or the bulk compartment cannot be reached in flight.',
    level: VALIDATION_LEVELS.ATTENTION,
    configurable: true,
    defaultEnabled: true,
    check: (ulds) => {
      const violations = ulds.filter(u =>
        u.section !== 'mainDeck' && (u.dg_items || []).some((l: DgLine) => l.notoc && needsAccess(l))
      );
      return violations.length > 0 ? {
        failed: true,
        message: `CAO packages that cannot be reached in flight (not on the main deck): ${violations.map(u => `${u.uld_id} (${u.position})`).join(', ')}`,
        affectedUlds: violations.map(u => u.uld_id)
      } : { failed: false };
    }
  },
  aviDgSeparation: {
    id: 'aviDgSeparation',
    name: 'AVI/DG Separation',
    description: 'Live animals must be separated from dangerous goods',
    level: VALIDATION_LEVELS.ATTENTION,
    configurable: true,
    defaultEnabled: true,
    check: (ulds) => {
      const aviUlds = ulds.filter(u => u.category === 'live_animals' || u.flags?.includes('AVI'));
      const dgUlds = ulds.filter(u => u.hazmat || u.flags?.includes('DG'));
      
      if (aviUlds.length === 0 || dgUlds.length === 0) return { failed: false };
      
      // Check if in same section
      const aviSections = new Set(aviUlds.map(u => u.section));
      const dgSections = new Set(dgUlds.map(u => u.section));
      
      const overlap = [...aviSections].filter(s => dgSections.has(s));
      if (overlap.length > 0) {
        return {
          failed: true,
          message: `Live animals and DG in same section: ${overlap.join(', ')}`,
          affectedUlds: [...aviUlds.map(u => u.uld_id), ...dgUlds.map(u => u.uld_id)]
        };
      }
      return { failed: false };
    }
  },
  dgSegregation: {
    id: 'dgSegregation',
    name: 'DG Segregation',
    description: `Dangerous goods whose hazard labels must be kept apart (for example a flammable liquid and an oxidizer) in the same ULD or in adjacent positions. ${SEGREGATION_NOTE}`,
    level: VALIDATION_LEVELS.ATTENTION,
    configurable: true,
    defaultEnabled: true,
    check: (ulds, context) => {
      const withDg = ulds
        .map(u => ({ uld: u, lines: (u.dg_items || []).filter((l: DgLine) => l.notoc) as DgLine[] }))
        .filter(x => x.lines.length > 0);
      if (withDg.length === 0) return { failed: false };

      const conflicts: Array<{ a: string; b: string; reason: string }> = [];
      for (let i = 0; i < withDg.length; i++) {
        // inside one ULD
        const own = withDg[i].lines;
        for (let x = 0; x < own.length; x++) {
          for (let y = x + 1; y < own.length; y++) {
            const reason = segregationConflict(own[x], own[y]);
            if (reason) conflicts.push({ a: withDg[i].uld.uld_id, b: withDg[i].uld.uld_id, reason: `${reason}, in the same ULD` });
          }
        }
        // between ULDs: only when they sit next to each other (needs the aircraft's layout)
        if (!context?.aircraftConfig) continue;
        for (let j = i + 1; j < withDg.length; j++) {
          if (!areUldsAdjacent(context.aircraftConfig, withDg[i].uld, withDg[j].uld)) continue;
          for (const la of withDg[i].lines) {
            for (const lb of withDg[j].lines) {
              const reason = segregationConflict(la, lb);
              if (reason) conflicts.push({ a: withDg[i].uld.uld_id, b: withDg[j].uld.uld_id, reason: `${reason}, in adjacent positions` });
            }
          }
        }
      }

      if (conflicts.length === 0) return { failed: false };
      return {
        failed: true,
        message: conflicts.map(c => `${c.a === c.b ? c.a : `${c.a} / ${c.b}`}: ${c.reason}`).join('; '),
        affectedUlds: conflicts.flatMap(c => [c.a, c.b])
      };
    }
  },
  coldChainProximity: {
    id: 'coldChainProximity',
    name: 'Cold Chain Proximity',
    description: 'Temperature-controlled cargo placed next to electronics or machinery. Informational only: packed in a ULD these do not really give off heat, but some operators like to keep them apart. Live animals are not treated as cold chain.',
    level: VALIDATION_LEVELS.INFO,
    configurable: true,
    defaultEnabled: true,
    check: (ulds, context) => {
      // adjacency depends on the aircraft's layout; without it we cannot say anything
      if (!context?.aircraftConfig) return { failed: false };

      const tempUlds = ulds.filter(u =>
        u.category !== 'live_animals' && (u.temp_controlled || u.flags?.includes('TEMP'))
      );
      const heatSources = ulds.filter(u => 
        u.category === 'electronics' || u.category === 'industrial_machinery'
      );
      
      if (tempUlds.length === 0 || heatSources.length === 0) return { failed: false };
      
      // Check adjacency in same section
      const warnings = [];
      for (const temp of tempUlds) {
        for (const heat of heatSources) {
          if (areUldsAdjacent(context.aircraftConfig, temp, heat)) {
            warnings.push({ temp: temp.uld_id, heat: heat.uld_id });
          }
        }
      }
      
      if (warnings.length > 0) {
        return {
          failed: true,
          message: `Cold cargo next to electronics/machinery: ${warnings.map(w => `${w.temp}/${w.heat}`).join(', ')} - check for heat-generating equipment`,
          affectedUlds: warnings.flatMap(w => [w.temp, w.heat])
        };
      }
      return { failed: false };
    }
  },
  heavyCargoFloorLoad: {
    id: 'heavyCargoFloorLoad',
    name: 'Heavy Cargo Floor Loading',
    description: 'Heavy ULDs may require floor loading verification',
    level: VALIDATION_LEVELS.INFO,
    configurable: true,
    defaultEnabled: true,
    check: (ulds) => {
      const heavyUlds = ulds.filter(u => u.weight > 5000 || u.flags?.includes('HEAVY'));
      if (heavyUlds.length === 0) return { failed: false };
      
      return {
        failed: true,
        message: `Heavy cargo present: ${heavyUlds.map(u => `${u.uld_id} (${u.weight}kg)`).join(', ')} - verify floor loading limits`,
        affectedUlds: heavyUlds.map(u => u.uld_id)
      };
    }
  },
  cgLimits: {
    id: 'cgLimits',
    name: 'CG Position',
    description: 'Center of gravity outside recommended range',
    level: VALIDATION_LEVELS.CAUTION,
    configurable: false,
    defaultEnabled: true,
    check: (ulds, context) => {
      if (!context?.cgPosition || !context?.cgRange) return { failed: false };
      
      const { cgPosition, cgRange } = context;
      if (cgPosition < cgRange.forward || cgPosition > cgRange.aft) {
        return {
          failed: true,
          message: `CG at ${cgPosition.toFixed(1)}% MAC is outside limits (${cgRange.forward}-${cgRange.aft}%)`,
          affectedUlds: []
        };
      }
      return { failed: false };
    }
  },
  sectionOverweight: {
    id: 'sectionOverweight',
    name: 'Section Weight Limits',
    description: 'Section exceeds maximum weight',
    level: VALIDATION_LEVELS.ATTENTION,
    configurable: false,
    defaultEnabled: true,
    check: (ulds, context) => {
      if (!context?.sectionWeights) return { failed: false };
      
      const violations = [];
      for (const [section, data] of Object.entries(context.sectionWeights)) {
        const sectionData = data as { name: string; weight: number; maxWeight: number };
        if (sectionData.weight > sectionData.maxWeight) {
          violations.push(`${sectionData.name}: ${sectionData.weight}/${sectionData.maxWeight}kg`);
        }
      }
      
      if (violations.length > 0) {
        return {
          failed: true,
          message: `Section overweight: ${violations.join(', ')}`,
          affectedUlds: []
        };
      }
      return { failed: false };
    }
  }
};

export const validateCargoLoad = (ulds, context = {}, enabledRules = null) => {
  const results = {
    isValid: true,
    warnings: [],
    errors: [],
    infos: []
  };
  
  for (const [ruleId, rule] of Object.entries(RULES)) {
    // Check if rule is enabled
    if (enabledRules && rule.configurable && !enabledRules[ruleId]) continue;
    if (!enabledRules && !rule.defaultEnabled) continue;
    
    const result = rule.check(ulds, context);
    
    if (result.failed) {
      const warning = {
        ruleId,
        ruleName: rule.name,
        level: rule.level,
        message: result.message,
        // a ULD can be reported by several pairs of the same rule; list it once
        affectedUlds: [...new Set<string>(result.affectedUlds || [])],
        explanation: rule.description
      };
      
      if (rule.level === VALIDATION_LEVELS.ATTENTION) {
        results.warnings.push(warning);
      } else if (rule.level === VALIDATION_LEVELS.CAUTION) {
        results.errors.push(warning);
      } else {
        results.infos.push(warning);
      }
    }
  }
  
  results.isValid = results.warnings.length === 0;
  return results;
};

/** Every configurable rule mapped to its default on/off state. */
export const getDefaultEnabledRules = (): Record<string, boolean> =>
  Object.fromEntries(
    Object.entries(RULES)
      .filter(([, rule]) => rule.configurable)
      .map(([id, rule]) => [id, rule.defaultEnabled])
  );

export const getValidationRules = () => {
  return Object.entries(RULES)
    .filter(([_, rule]) => rule.configurable)
    .map(([id, rule]) => ({
      id,
      name: rule.name,
      description: rule.description,
      level: rule.level,
      defaultEnabled: rule.defaultEnabled
    }));
};

export const recalculateCG = (ulds, config) => {
  const sectionCgArms = {
    mainDeck: 0.5,
    forwardHold: 0.3,
    aftHold: 0.7,
    bulk: 0.85
  };
  
  let totalMoment = 0;
  let totalWeight = 0;
  
  for (const uld of ulds) {
    const arm = sectionCgArms[uld.section] || 0.5;
    totalMoment += uld.weight * arm;
    totalWeight += uld.weight;
  }
  
  if (totalWeight === 0) return config?.cgTarget || 28;
  
  const cgPercent = (totalMoment / totalWeight);
  const cgRange = (config?.cgRange?.aft || 44) - (config?.cgRange?.forward || 14);
  
  return (config?.cgRange?.forward || 14) + (cgPercent * cgRange);
};

export const recalculateSectionWeights = (ulds, config) => {
  const sectionWeights: { [key: string]: { name: string; weight: number; maxWeight: number; utilization: number } } = {};
  
  for (const [sectionKey, section] of Object.entries(config?.sections || {})) {
    const sectionData = section as { name: string; maxWeight: number };
    sectionWeights[sectionKey] = {
      name: sectionData.name,
      weight: 0,
      maxWeight: sectionData.maxWeight,
      utilization: 0
    };
  }
  
  for (const uld of ulds) {
    if (sectionWeights[uld.section]) {
      sectionWeights[uld.section].weight += uld.weight;
    }
  }
  
  for (const section of Object.values(sectionWeights)) {
    section.utilization = Math.round((section.weight / section.maxWeight) * 100);
  }
  
  return sectionWeights;
};