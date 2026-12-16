// Flight scenario and contract generator

export const SCENARIOS = {
  emergency_medical: {
    id: 'emergency_medical',
    name: 'Emergency Medical Shipment',
    icon: '🏥',
    description: 'Urgent medical supplies or organ transport requiring priority handling',
    cargoCategories: ['pharmaceuticals'],
    forceCategories: true,
    dispatcherRemarks: [
      'PRIORITY: Emergency medical shipment - time critical cargo',
      'Ensure cold chain integrity maintained throughout',
      'Coordinate with ground handling for expedited offload'
    ],
    documentNotes: 'EMERGENCY MEDICAL - PRIORITY HANDLING REQUIRED',
    flags: ['TEMP']
  },
  aog_parts: {
    id: 'aog_parts',
    name: 'Aircraft-on-Ground (AOG)',
    icon: '✈️',
    description: 'Critical aircraft parts for grounded aircraft',
    cargoCategories: ['industrial_machinery', 'automotive'],
    forceCategories: false,
    dispatcherRemarks: [
      'AOG SHIPMENT: Critical aircraft parts - expedite handling',
      'Verify AWB documentation matches aircraft tail number',
      'Contact destination station for confirmed acceptance'
    ],
    documentNotes: 'AOG - AIRCRAFT ON GROUND - CRITICAL PARTS',
    flags: []
  },
  high_value: {
    id: 'high_value',
    name: 'High-Value Secure Cargo',
    icon: '💎',
    description: 'Valuable cargo requiring enhanced security measures',
    cargoCategories: ['electronics', 'pharmaceuticals'],
    forceCategories: false,
    dispatcherRemarks: [
      'HIGH VALUE CARGO: Enhanced security protocols in effect',
      'Secure storage required - chain of custody documentation',
      'Armed escort may be required at destination'
    ],
    documentNotes: 'HIGH VALUE - SECURE HANDLING REQUIRED',
    flags: []
  },
  live_animal: {
    id: 'live_animal',
    name: 'Live Animal Transport',
    icon: '🐾',
    description: 'Special handling for live animal cargo',
    cargoCategories: ['live_animals'],
    forceCategories: true,
    dispatcherRemarks: [
      'LIVE ANIMALS: AVIH procedures in effect',
      'Ensure adequate ventilation and temperature control',
      'Feeding/watering schedule attached to NOTOC',
      'No DG cargo in adjacent positions'
    ],
    documentNotes: 'LIVE ANIMALS - SPECIAL HANDLING REQUIRED',
    flags: ['AVI', 'TEMP']
  },
  dg_charter: {
    id: 'dg_charter',
    name: 'Dangerous Goods Charter',
    icon: '☢️',
    description: 'Hazardous materials requiring full DG compliance',
    cargoCategories: ['dangerous_goods'],
    forceCategories: true,
    dispatcherRemarks: [
      'FULL DG CHARTER: All cargo is hazardous materials',
      'NOTOC required - verify all documentation',
      'Emergency procedures brief required for crew',
      'Segregation requirements must be verified'
    ],
    documentNotes: 'DANGEROUS GOODS CHARTER - FULL DG LOAD',
    flags: ['DG']
  },
  humanitarian: {
    id: 'humanitarian',
    name: 'Humanitarian Relief',
    icon: '🤝',
    description: 'Emergency relief supplies for disaster response',
    cargoCategories: ['general_freight', 'pharmaceuticals', 'textiles', 'industrial_machinery'],
    forceCategories: false,
    dispatcherRemarks: [
      'HUMANITARIAN MISSION: Relief supplies for disaster area',
      'Priority customs clearance arranged',
      'Coordinate with relief organization at destination'
    ],
    documentNotes: 'HUMANITARIAN RELIEF CARGO',
    flags: []
  },
  military_charter: {
    id: 'military_charter',
    name: 'Military/Government Charter',
    icon: '🎖️',
    description: 'Government or military contract cargo',
    cargoCategories: ['general_freight', 'industrial_machinery'],
    forceCategories: false,
    dispatcherRemarks: [
      'GOVERNMENT CONTRACT: Security clearance required',
      'Classified manifest - need-to-know basis only',
      'Special ground handling procedures in effect'
    ],
    documentNotes: 'GOVERNMENT/MILITARY CHARTER',
    flags: []
  },
  perishable_express: {
    id: 'perishable_express',
    name: 'Perishable Express',
    icon: '🐟',
    description: 'Time-sensitive perishable goods',
    cargoCategories: ['seafood'],
    forceCategories: true,
    dispatcherRemarks: [
      'PERISHABLE EXPRESS: Time-critical fresh cargo',
      'Maintain cold chain - verify reefer container function',
      'Expedited customs clearance arranged'
    ],
    documentNotes: 'PERISHABLE EXPRESS - TIME CRITICAL',
    flags: ['TEMP', 'PER']
  }
};

export const PRESETS = {
  mixed_express: {
    id: 'mixed_express',
    name: 'Mixed Express Freight',
    icon: '📦',
    description: 'Standard mix of general cargo and express shipments',
    cargoMode: 'mixed',
    categories: ['general_freight', 'ecommerce', 'electronics', 'textiles'],
    scenario: null
  },
  pharma_heavy: {
    id: 'pharma_heavy',
    name: 'Pharma Heavy',
    icon: '💊',
    description: 'Pharmaceutical-focused load with cold chain requirements',
    cargoMode: 'mixed',
    categories: ['pharmaceuticals'],
    primaryCategory: 'pharmaceuticals',
    scenario: 'emergency_medical'
  },
  dg_charter: {
    id: 'dg_charter',
    name: 'DG Charter',
    icon: '⚠️',
    description: 'Full dangerous goods charter flight',
    cargoMode: 'single',
    primaryCategory: 'dangerous_goods',
    scenario: 'dg_charter'
  },
  live_animal: {
    id: 'live_animal',
    name: 'Live Animal Transport',
    icon: '🐾',
    description: 'Dedicated animal transport flight',
    cargoMode: 'single',
    primaryCategory: 'live_animals',
    scenario: 'live_animal'
  },
  seafood_express: {
    id: 'seafood_express',
    name: 'Seafood Express',
    icon: '🦞',
    description: 'Fresh seafood and perishables',
    cargoMode: 'single',
    primaryCategory: 'seafood',
    scenario: 'perishable_express'
  },
  ecommerce_consolidation: {
    id: 'ecommerce_consolidation',
    name: 'E-Commerce Consolidation',
    icon: '🛒',
    description: 'Consolidated e-commerce and express parcels',
    cargoMode: 'single',
    primaryCategory: 'ecommerce',
    scenario: null
  }
};

export const getScenario = (scenarioId) => {
  return SCENARIOS[scenarioId] || null;
};

export const getPreset = (presetId) => {
  return PRESETS[presetId] || null;
};

export const applyScenarioToRemarks = (baseRemarks, scenarioId) => {
  const scenario = SCENARIOS[scenarioId];
  if (!scenario) return baseRemarks;
  
  return [...scenario.dispatcherRemarks, '', ...baseRemarks];
};

export const getScenarioDocumentNote = (scenarioId) => {
  const scenario = SCENARIOS[scenarioId];
  return scenario?.documentNotes || null;
};