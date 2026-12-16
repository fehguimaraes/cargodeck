import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Plane, Package, FileText, RefreshCw, 
  AlertTriangle, Loader2, Sparkles, History,
  Pencil, ShieldCheck, PenLine
} from 'lucide-react';
import { createPageUrl } from '@/utils';

import SimBriefImport from '@/components/cargo/SimBriefImport';
import ManualFlightEntry from '@/components/cargo/ManualFlightEntry';
import FlightInfoCard from '@/components/cargo/FlightInfoCard';
import CargoConfigPanel from '@/components/cargo/CargoConfigPanel';
import PayloadUtilization from '@/components/cargo/PayloadUtilization';
import { operatorOf } from '@/components/cargo/ULDOwners';
import RepackDialog from '@/components/cargo/RepackDialog';
import { buildLmc } from '@/components/cargo/Lmc';
import LoadingPanel from '@/components/cargo/LoadingPanel';
import { stateAt } from '@/components/cargo/Loading';
import { buildLoadingScript, uldsAt, totalAt } from '@/components/cargo/Events';
import type { LoadingScript } from '@/components/cargo/Events';
import { initialFlow, issuePlan, revokePlan, beginLoading, setSpeed as setFlowSpeed, advance, elapsedAt, canEdit, reset as resetFlow, PHASE_LABEL } from '@/components/cargo/LoadingFlow';
import AircraftDiagram from '@/components/cargo/AircraftDiagram';
import EditableULDList from '@/components/cargo/EditableULDList';
import DispatcherRemarks from '@/components/cargo/DispatcherRemarks';
import DocumentExport from '@/components/cargo/DocumentExport';
import ValidationDisplay from '@/components/cargo/ValidationDisplay';
import ValidationRulesPanel from '@/components/cargo/ValidationRulesPanel';
import { loadEnabledRules, saveEnabledRules } from '@/components/cargo/RuleSettings';
import ScenarioSelector from '@/components/cargo/ScenarioSelector';
import { generateCargoLoad, generateManifestNumber } from '@/components/cargo/CargoGenerator';
import { validateCargoLoad, recalculateCG, recalculateSectionWeights } from '@/components/cargo/ValidationEngine';
import { cgLimits } from '@/components/cargo/CenterOfGravity';
import { evaluateLoad } from '@/components/cargo/MoveEngine';
import { getPreset, getScenario, applyScenarioToRemarks } from '@/components/cargo/ScenarioGenerator';
import { getAircraftConfig, convertWeight } from '@/components/cargo/AircraftData';
import { aircraftPlan, targetPayload } from '@/components/cargo/PayloadPlanner';
import { createRng, newSeed, parseSeed } from '@/components/cargo/Random';
import SeedBadge from '@/components/cargo/SeedBadge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import FlightEditor from '@/components/cargo/FlightEditor';
import { firstEdition, reviseEdition } from '@/components/cargo/LoadsheetEdition';
import type { EditionState } from '@/components/cargo/LoadsheetEdition';
import { loadSession, saveSession, clearSession } from '@/components/cargo/Session';
import type { PayloadMode } from '@/components/cargo/PayloadPlanner';

const DEFAULT_CONFIG = {
  cargoMode: 'mixed',
  primaryCategory: 'general_freight',
  payloadMode: 'auto' as PayloadMode,
  manualPayload: '',
  seed: '',
  displayUnit: 'KG',
  useRealWorldCompanies: true,
  loadingEvents: 'random' as 'random' | 'none'
};

export default function Dashboard() {
  // what the last visit left in this browser (nothing leaves it), read once
  const [restored] = useState(() => loadSession());
  const [flightData, setFlightData] = useState(restored?.flightData ?? null);
  // the load as planned; `cargoData` below adds what has happened during the loading
  const [plannedCargo, setCargoData] = useState(restored?.plannedCargo ?? null);
  const [manifestNumber, setManifestNumber] = useState(restored?.manifestNumber ?? null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState(restored?.selectedScenario ?? null);
  const [selectedPreset, setSelectedPreset] = useState(restored?.selectedPreset ?? null);
  
  // The stage of the load: planning, plan issued, loading, complete. Only planning allows edits.
  const [flow, setFlow] = useState(() => restored?.flow ?? initialFlow());
  const [loadingScript, setLoadingScript] = useState<LoadingScript | null>(restored?.loadingScript ?? null);
  // the edition of the Loadsheet once the loading plan is issued (EDNO), and the flight editor
  const [loadsheetEdition, setLoadsheetEdition] = useState<EditionState | null>(restored?.loadsheetEdition ?? null);
  const [editFlightOpen, setEditFlightOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const planning = canEdit(flow);

  useEffect(() => {
    if (flow.phase !== 'loading') return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [flow.phase]);
  useEffect(() => {
    if (flow.phase === 'loading' && loadingScript) setFlow(f => advance(f, now, loadingScript.plan.total));
  }, [now, flow.phase, loadingScript]);
  useEffect(() => {
    if (!plannedCargo) { setFlow(resetFlow()); setLoadingScript(null); setLoadsheetEdition(null); }
  }, [plannedCargo]);

  const [enabledRules, setEnabledRules] = useState(loadEnabledRules);
  useEffect(() => saveEnabledRules(enabledRules), [enabledRules]);

  // The load as it is now: the plan, plus the events that have happened so far (late cargo, offloads, reweighs)
  const elapsed = elapsedAt(flow, now);
  const eventsDone = loadingScript && (flow.phase === 'loading' || flow.phase === 'complete')
    ? loadingScript.events.filter(e => e.at <= elapsed).length
    : 0;
  const cargoData = useMemo(() => {
    if (!plannedCargo || !loadingScript || eventsDone === 0) return plannedCargo;
    const ulds = uldsAt(plannedCargo.ulds, loadingScript.events, elapsed);
    const live = evaluateLoad(ulds, getAircraftConfig(flightData.aircraft_type), enabledRules);
    return {
      ...plannedCargo, ulds, totalWeight: live.totalWeight, cgPosition: live.cgPosition,
      sectionWeights: live.sectionWeights, cgRange: live.cgRange, payloadUtilization: live.payloadUtilization
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plannedCargo, loadingScript, eventsDone, flightData, enabledRules]);

  const lmc = useMemo(
    () => (plannedCargo && loadingScript && eventsDone > 0
      ? buildLmc(plannedCargo.ulds, loadingScript.events, elapsed, getAircraftConfig(flightData.aircraft_type))
      : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plannedCargo, loadingScript, eventsDone, flightData]
  );

  const [config, setConfig] = useState({ ...DEFAULT_CONFIG, ...(restored?.config ?? {}) });

  // Keep the session in this browser: shortly after every change, every few seconds while the load
  // is going on board (so a closed tab loses little), and when the page is hidden.
  const sessionRef = React.useRef<any>(null);
  sessionRef.current = { flightData, plannedCargo, manifestNumber, config, selectedScenario, selectedPreset, flow, loadingScript, loadsheetEdition };
  useEffect(() => {
    const id = setTimeout(() => saveSession(sessionRef.current), 300);
    return () => clearTimeout(id);
  }, [flightData, plannedCargo, manifestNumber, config, selectedScenario, selectedPreset, flow, loadingScript, loadsheetEdition]);
  useEffect(() => {
    if (flow.phase !== 'loading') return;
    const id = setInterval(() => saveSession(sessionRef.current), 5000);
    return () => clearInterval(id);
  }, [flow.phase]);
  useEffect(() => {
    const flush = () => saveSession(sessionRef.current);
    const hidden = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', hidden);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', hidden); };
  }, []);

  // Validation results - recalculated when cargo changes
  const validationResults = useMemo(() => {
    if (!cargoData || !flightData) return null;
    const aircraftConfig = getAircraftConfig(flightData.aircraft_type);
    return validateCargoLoad(cargoData.ulds, {
      cgPosition: cargoData.cgPosition,
      cgRange: cargoData.cgRange,
      sectionWeights: cargoData.sectionWeights,
      aircraftConfig
    }, enabledRules);
  }, [cargoData, flightData, enabledRules]);

  const handleSimBriefImport = useCallback((data) => {
    setFlightData(data);
    setCargoData(null);
    setManifestNumber(null);
    setLoadsheetEdition(null);
    // a manual weight belongs to the flight it was typed for
    setConfig(prev => ({ ...prev, payloadMode: (prev.payloadMode === 'manual' ? 'auto' : prev.payloadMode) as PayloadMode, manualPayload: '', seed: '' }));
    
    // Auto-detect unit from SimBrief
    if (data.payload_unit) {
      setConfig(prev => ({ ...prev, displayUnit: data.payload_unit }));
    }
  }, []);

  const generateCargo = useCallback((preserveLocked = false) => {
    if (!flightData) return;
    
    setIsGenerating(true);
    
    // Get locked ULDs if preserving
    const lockedUlds = preserveLocked && cargoData 
      ? cargoData.ulds.filter(u => u.locked)
      : [];
    const lockedWeightKg = lockedUlds.reduce((sum, u) => sum + u.weight, 0);

    // How much to load: the ceiling from the OFP / aircraft, scaled by the payload mode
    const payloadPlan = flightData.payload_plan
      ?? aircraftPlan(getAircraftConfig(flightData.aircraft_type), flightData.payload_unit);
    const lockedWeight = convertWeight(lockedWeightKg, 'KG', payloadPlan.unit);
    // A pinned seed repeats the manifest; otherwise every generation gets a new one
    const pinned = parseSeed(config.seed);
    const seed = pinned.valid ? pinned.seed : newSeed();
    const payloadToLoad = targetPayload(
      payloadPlan, config.payloadMode, parseFloat(config.manualPayload), createRng(seed, 'payload').next
    );
    
    // Small delay for UX
    setTimeout(() => {
      // Apply scenario settings if selected
      const scenario = selectedScenario ? getScenario(selectedScenario) : null;
      const effectiveCargoMode = scenario?.forceCategories ? 'single' : config.cargoMode;
      const effectivePrimaryCategory = scenario?.forceCategories 
        ? scenario.cargoCategories[0] 
        : config.primaryCategory;

      const cargo = generateCargoLoad({
        aircraftType: flightData.aircraft_type,
        totalPayload: Math.max(0, payloadToLoad - lockedWeight),
        payloadUnit: payloadPlan.unit,
        cargoMode: effectiveCargoMode,
        primaryCategory: effectivePrimaryCategory,
        // a scenario that does not force one category still sets which ones the mix draws from
        categories: scenario && !scenario.forceCategories && config.cargoMode !== 'single' ? scenario.cargoCategories : undefined,
        useRealWorldCompanies: config.useRealWorldCompanies,
        scenario: scenario,
        origin: flightData.origin,
        destination: flightData.destination,
        occupiedPositions: lockedUlds.map(u => `${u.section}:${u.position}`),
        operator: operatorOf(flightData),
        seed
      });
      
      // Merge locked ULDs back in
      if (lockedUlds.length > 0) {
        cargo.ulds = [...lockedUlds, ...cargo.ulds];
        const aircraftConfig = getAircraftConfig(flightData.aircraft_type);
        cargo.totalWeight = cargo.ulds.reduce((sum, u) => sum + u.weight, 0);
        cargo.cgPosition = recalculateCG(cargo.ulds, aircraftConfig);
        cargo.cgRange = cgLimits(cargo.ulds, aircraftConfig);
        cargo.sectionWeights = recalculateSectionWeights(cargo.ulds, aircraftConfig);
        cargo.payloadUtilization = Math.round((cargo.totalWeight / aircraftConfig.maxPayload) * 100);
      }

      // Apply scenario remarks
      if (scenario) {
        cargo.remarks = applyScenarioToRemarks(cargo.remarks, selectedScenario);
        cargo.scenarioNote = scenario.documentNotes;
      }
      
      setCargoData(cargo);
      setManifestNumber(generateManifestNumber(cargo.seed));
      setIsGenerating(false);
    }, 500);
  }, [flightData, config, cargoData, selectedScenario]);

  const regenerateCargo = useCallback(() => {
    generateCargo(true); // Preserve locked ULDs
  }, [generateCargo]);

  // Handle ULD updates in edit mode (a single ULD, or several when a move swaps two of them)
  const [repackUld, setRepackUld] = useState(null);

  // The flight edited by hand or refilled from a new OFP. The load stays, unless the aircraft changed.
  // After the plan is issued, new weights or fuel make a new Loadsheet edition.
  const handleFlightSave = useCallback((next) => {
    if (next.aircraft_type !== flightData?.aircraft_type) {
      setCargoData(null);
      setManifestNumber(null);
      setLoadsheetEdition(null);
    } else {
      setLoadsheetEdition(prev => reviseEdition(prev, next.weights_plan));
    }
    setFlightData(next);
    setConfig(prev => ({ ...prev, displayUnit: next.payload_unit || prev.displayUnit }));
  }, [flightData]);

  // Drop the flight, the load and the saved session. The settings the user chose for the display stay.
  const [confirmNew, setConfirmNew] = useState(false);
  const startNewFlight = useCallback(() => {
    clearSession();
    setConfirmNew(false);
    setFlightData(null);
    setCargoData(null);
    setManifestNumber(null);
    setLoadsheetEdition(null);
    setSelectedScenario(null);
    setSelectedPreset(null);
    setEditMode(false);
    setRepackUld(null);
    setConfig(prev => ({ ...DEFAULT_CONFIG, displayUnit: prev.displayUnit, useRealWorldCompanies: prev.useRealWorldCompanies }));
  }, []);

  const handleIssue = useCallback(() => {
    if (!plannedCargo || !flightData) return;
    setEditMode(false);
    setRepackUld(null);
    setLoadingScript(buildLoadingScript(
      plannedCargo.ulds,
      { aircraftType: flightData.aircraft_type, operator: operatorOf(flightData), origin: flightData.origin, destination: flightData.destination, useRealWorldCompanies: config.useRealWorldCompanies },
      plannedCargo.seed,
      config.loadingEvents
    ));
    setFlow(issuePlan);
    setLoadsheetEdition(firstEdition(flightData.weights_plan));
  }, [plannedCargo, flightData, config.useRealWorldCompanies, config.loadingEvents]);

  // what the map shows while the load is being put on board
  const loadStatus = useMemo(
    () => (loadingScript && (flow.phase === 'loading' || flow.phase === 'complete') ? stateAt(loadingScript.plan, elapsed).status : null),
    [loadingScript, flow.phase, elapsed]
  );

  // The contents of a ULD moved into a new unit: the old ULD is replaced by the new one.
  const handleRepack = useCallback((oldId, newUld) => {
    if (!cargoData) return;
    const newUlds = cargoData.ulds.map(u => (u.uld_id === oldId ? newUld : u));
    const aircraftConfig = getAircraftConfig(flightData.aircraft_type);
    const { totalWeight, cgPosition, sectionWeights, payloadUtilization, cgRange } = evaluateLoad(newUlds, aircraftConfig, enabledRules);
    setCargoData({ ...cargoData, ulds: newUlds, totalWeight, cgPosition, sectionWeights, payloadUtilization, cgRange });
  }, [cargoData, flightData, enabledRules]);

  const handleUldUpdate = useCallback((updated) => {
    if (!cargoData) return;
    
    const updates = new Map((Array.isArray(updated) ? updated : [updated]).map(u => [u.uld_id, u]));
    const newUlds = cargoData.ulds.map(u => updates.get(u.uld_id) ?? u);
    
    const aircraftConfig = getAircraftConfig(flightData.aircraft_type);
    const { totalWeight, cgPosition, sectionWeights, payloadUtilization, cgRange } = evaluateLoad(newUlds, aircraftConfig, enabledRules);
    
    setCargoData({
      ...cargoData,
      ulds: newUlds,
      totalWeight,
      cgPosition,
      sectionWeights,
      payloadUtilization,
      cgRange
    });
  }, [cargoData, flightData, enabledRules]);

  // Handle preset selection
  const handlePresetChange = useCallback((presetId) => {
    const preset = getPreset(presetId);
    if (!preset) return;
    
    setSelectedPreset(presetId);
    setConfig(prev => ({
      ...prev,
      cargoMode: preset.cargoMode || prev.cargoMode,
      primaryCategory: preset.primaryCategory || prev.primaryCategory
    }));
    if (preset.scenario) {
      setSelectedScenario(preset.scenario);
    }
  }, []);

  const handleClearScenario = useCallback(() => {
    setSelectedScenario(null);
    setSelectedPreset(null);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 rounded-lg p-2">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">CargoDeck</h1>
                <p className="text-xs text-slate-400">Cargo Operations Manifest Generator</p>
              </div>
            </div>
            
            {cargoData && (
              <div className="flex items-center gap-3">
                <SeedBadge
                  seed={cargoData.seed}
                  pinned={config.seed === cargoData.seed}
                  onTogglePin={() => setConfig(prev => ({ ...prev, seed: prev.seed === cargoData.seed ? '' : cargoData.seed }))}
                />
                {/* Edit Mode Toggle */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-lg border border-slate-700">
                  <Pencil className={`w-4 h-4 ${editMode ? 'text-blue-400' : 'text-slate-500'}`} />
                  <Label htmlFor="edit-mode" className="text-xs text-slate-400 cursor-pointer">Edit</Label>
                  <Switch 
                    id="edit-mode"
                    checked={editMode && planning}
                    disabled={!planning}
                    onCheckedChange={setEditMode}
                  />
                </div>
                
                <DocumentExport 
                  flightData={flightData}
                  cargoData={cargoData}
                  manifestNumber={manifestNumber}
                  displayUnit={config.displayUnit?.toLowerCase() as 'kg' | 'lbs'}
                  scenarioNote={cargoData.scenarioNote}
                  status={PHASE_LABEL[flow.phase]}
                  lmc={lmc}
                  loadsheetCargo={flow.phase === 'complete' ? cargoData : plannedCargo}
                  loadsheetEdition={loadsheetEdition}
                />
                <Button 
                  variant="outline" 
                  onClick={regenerateCargo}
                  disabled={!planning}
                  className="bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-40"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
              </div>
            )}
            
            {flightData && (
              <Button
                variant="outline"
                onClick={() => setEditFlightOpen(true)}
                className="bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-40"
              >
                <PenLine className="w-4 h-4 mr-2" />
                Edit flight
              </Button>
            )}
            {flightData && (
              <Button
                variant="outline"
                onClick={() => (plannedCargo ? setConfirmNew(true) : startNewFlight())}
                className="bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-40"
              >
                <Plane className="w-4 h-4 mr-2" />
                New flight
              </Button>
            )}
            <Link to={createPageUrl('History')}>
              <Button variant="ghost" className="text-slate-400 hover:text-white">
                <History className="w-4 h-4 mr-2" />
                History
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 py-2">
        <Alert className="bg-slate-800/50 border-slate-700">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          <AlertDescription className="text-slate-400 text-xs">
            <strong className="text-slate-300">Simulation Only:</strong> Cargo, shipments, and documents are generated for flight simulation purposes. 
            Company names may be real, used only for realism: no affiliation is implied and none of them handled these shipments. Turn off real-world names for fictional ones. This tool does not control simulator systems.
          </AlertDescription>
        </Alert>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {!flightData ? (
          // Initial State - Import Flight
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-6">
              <SimBriefImport onImport={handleSimBriefImport} />
              <ManualFlightEntry onSubmit={handleSimBriefImport} />
              
              <div className="bg-slate-900/50 rounded-xl p-6 border border-slate-800">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Plane className="w-5 h-5 text-blue-400" />
                  Getting Started
                </h2>
                <ol className="space-y-3 text-sm text-slate-400">
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                    <span>Create a flight plan in SimBrief with your desired cargo payload</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                    <span>Import the flight using your Pilot ID or OFP ID above</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
                    <span>Configure cargo type (mixed or single commodity)</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">4</span>
                    <span>Generate realistic ULD distribution and documentation</span>
                  </li>
                </ol>
              </div>
            </div>
            
            <div className="bg-slate-900/50 rounded-xl p-6 border border-slate-800">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                Supported Features
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <h3 className="text-slate-300 font-medium">Aircraft</h3>
                  <ul className="text-slate-500 space-y-1">
                    <li>• Boeing 777F</li>
                    <li className="text-xs text-slate-600">Built around this one aircraft. Other freighters may come later.</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="text-slate-300 font-medium">Cargo Types</h3>
                  <ul className="text-slate-500 space-y-1">
                    <li>• General Freight</li>
                    <li>• Pharmaceuticals</li>
                    <li>• Seafood/Perishables</li>
                    <li>• Electronics</li>
                    <li>• Dangerous Goods</li>
                    <li>• And more...</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ) : !cargoData ? (
          // Flight Imported - Configure and Generate
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <FlightInfoCard flightData={flightData} displayUnit={config.displayUnit} />
              <CargoConfigPanel config={config} onChange={setConfig} payloadPlan={flightData?.payload_plan} />
              
              <Button 
                onClick={() => generateCargo(false)} 
                className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg"
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Cargo Manifest
                  </>
                )}
              </Button>
            </div>
            
            <div className="lg:col-span-2 space-y-6">
              <ScenarioSelector
                selectedScenario={selectedScenario}
                selectedPreset={selectedPreset}
                onScenarioChange={setSelectedScenario}
                onPresetChange={handlePresetChange}
                onClear={handleClearScenario}
              />
              
              <div className="bg-slate-900/50 rounded-xl p-6 border border-slate-800 flex items-center justify-center min-h-[200px]">
                <div className="text-center">
                  <Package className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-slate-400">Ready to Generate</h3>
                  <p className="text-slate-500 mt-2 max-w-md">
                    Configure your cargo preferences and click "Generate Cargo Manifest" to create 
                    a realistic ULD distribution with shipper/consignee details.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // Cargo Generated - Full View
          <div className="space-y-6">
            {/* Top Section - Flight Info and Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="space-y-6">
                <FlightInfoCard flightData={flightData} displayUnit={config.displayUnit} />
                <LoadingPanel
                  flow={flow}
                  script={loadingScript}
                  elapsed={elapsed}
                  lmc={lmc}
                  unitCount={cargoData.ulds.length}
                  std={flightData.departure_time}
                  hasCargo={!!cargoData}
                  onIssue={handleIssue}
                  onRevoke={() => { setFlow(revokePlan); setLoadingScript(null); setLoadsheetEdition(null); }}
                  onBegin={() => { const t = Date.now(); setNow(t); setFlow(f => beginLoading(f, t)); }}
                  onSpeed={(speed) => { const t = Date.now(); setNow(t); setFlow(f => setFlowSpeed(f, t, speed)); }}
                  onReopen={() => { setFlow(resetFlow()); setLoadingScript(null); setLoadsheetEdition(null); }}
                />
              </div>
              <div className="lg:col-span-2">
                <AircraftDiagram flightData={flightData} cargoData={cargoData} editable={editMode && planning} loadStatus={loadStatus} onMove={handleUldUpdate} onSelect={setRepackUld} enabledRules={enabledRules} displayUnit={config.displayUnit} />
              </div>
              <PayloadUtilization cargoData={cargoData} displayUnit={config.displayUnit} />
            </div>
            
            {/* Validation Summary */}
            {validationResults && (
              <ValidationDisplay validationResults={validationResults} />
            )}

            {/* Tabbed Content */}
            <Tabs defaultValue="ulds" className="w-full">
              <TabsList className="bg-slate-800 border border-slate-700">
                <TabsTrigger value="ulds" className="data-[state=active]:bg-blue-600">
                  <Package className="w-4 h-4 mr-2" />
                  ULD Details
                  {editMode && <Pencil className="w-3 h-3 ml-1 text-blue-400" />}
                </TabsTrigger>
                <TabsTrigger value="remarks" className="data-[state=active]:bg-blue-600">
                  <FileText className="w-4 h-4 mr-2" />
                  Remarks
                  {cargoData.notocRequired && (
                    <AlertTriangle className="w-4 h-4 ml-2 text-amber-400" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="validation" className="data-[state=active]:bg-blue-600">
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  Validation
                  {validationResults && !validationResults.isValid && (
                    <AlertTriangle className="w-4 h-4 ml-2 text-amber-400" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="config" className="data-[state=active]:bg-blue-600">
                  Settings
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="ulds" className="mt-4">
                <EditableULDList 
                  ulds={cargoData.ulds} 
                  displayUnit={config.displayUnit}
                  groupBySection={true}
                  onUldUpdate={handleUldUpdate}
                  onRepackRequest={setRepackUld}
                  aircraftType={flightData.aircraft_type}
                  editMode={editMode && planning}
                  enabledRules={enabledRules}
                />
              </TabsContent>
              
              <TabsContent value="remarks" className="mt-4">
                <DispatcherRemarks cargoData={cargoData} />
              </TabsContent>

              <TabsContent value="validation" className="mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ValidationDisplay validationResults={validationResults} />
                  <ScenarioSelector
                    selectedScenario={selectedScenario}
                    selectedPreset={selectedPreset}
                    onScenarioChange={setSelectedScenario}
                    onPresetChange={handlePresetChange}
                    onClear={handleClearScenario}
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="config" className="mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <CargoConfigPanel config={config} onChange={setConfig} payloadPlan={flightData?.payload_plan} />
                  <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
                    <h3 className="text-white font-medium mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                      <Button 
                        onClick={regenerateCargo}
                        variant="outline"
                        className="w-full bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-40"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Regenerate (Keep Locked ULDs)
                      </Button>
                      <Button 
                        onClick={() => generateCargo(false)}
                        variant="outline"
                        className="w-full bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-40"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Full Regenerate
                      </Button>
                      <Button 
                        onClick={() => setConfirmNew(true)}
                        variant="outline"
                        className="w-full bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-40"
                      >
                        <Plane className="w-4 h-4 mr-2" />
                        Import New Flight
                      </Button>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <ValidationRulesPanel enabledRules={enabledRules} onChange={setEnabledRules} />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {repackUld && cargoData && (
        <RepackDialog
          key={repackUld.uld_id}
          uld={repackUld}
          ulds={cargoData.ulds}
          aircraftType={flightData.aircraft_type}
          operator={operatorOf(flightData)}
          enabledRules={enabledRules}
          isOpen={true}
          onClose={() => setRepackUld(null)}
          onRepack={handleRepack}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-auto py-4 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500">
          CargoDeck is a simulation tool for flight simulation enthusiasts. 
          Not affiliated with any real airlines, cargo operators, or logistics companies.
        </div>
      </footer>
      {flightData && (
        <FlightEditor
          open={editFlightOpen}
          onOpenChange={setEditFlightOpen}
          flight={flightData}
          hasLoad={!!plannedCargo}
          planning={planning}
          onSave={handleFlightSave}
        />
      )}
      <AlertDialog open={confirmNew} onOpenChange={setConfirmNew}>
        <AlertDialogContent className="bg-slate-900 border-slate-700">
          <AlertDialogHeader className="">
            <AlertDialogTitle className="text-white">Start a new flight?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              The current flight, the load and the loading progress will be discarded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={startNewFlight}>New flight</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
