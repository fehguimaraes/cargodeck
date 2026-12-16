// Turns a SimBrief OFP (the JSON from xml.fetcher.php) into the flight data CargoDeck works with.

import { fullFlightNumber } from './FlightFormat';
import { AIRCRAFT_CONFIGS, isListed, convertWeight } from './AircraftData';
import { aircraftPlan, deriveCeiling } from './PayloadPlanner';
import type { WeightUnit } from './PayloadPlanner';

const num = (value: unknown) => {
  const n = parseFloat(value as string);
  return Number.isFinite(n) ? n : 0;
};

// SimBrief's ICAO code for an aircraft is not always the key CargoDeck uses (the 777F is B77L there).
const ICAO_ALIASES: Record<string, string> = { B77L: 'B77F' };
const FALLBACK_AIRCRAFT = 'B77F';

/**
 * Which CargoDeck aircraft an OFP's airframe is. Tries SimBrief's ICAO code, then its alias table,
 * then the profile's base type. An aircraft CargoDeck does not offer (unknown, or kept hidden) is reported as unsupported and
 * loaded with the fallback layout, instead of being silently treated as a 777F.
 */
export const resolveAircraft = (aircraft) => {
  const requested = aircraft?.icaocode || aircraft?.base_type || '';
  const candidates = [aircraft?.icaocode, ICAO_ALIASES[aircraft?.icaocode], aircraft?.base_type, ICAO_ALIASES[aircraft?.base_type]];
  const key = candidates.find(code => code && isListed(code));
  return key
    ? { type: key, supported: true, requested }
    : { type: FALLBACK_AIRCRAFT, supported: false, requested };
};

/**
 * How much the aircraft can carry given the weights and fuel of a plan (in `unit`): the ceiling for
 * the load. Falls back to the aircraft's own maximum when the plan has too little to work it out.
 * Used by the SimBrief import and by the flight form, so both give the same ceiling.
 */
export const payloadPlanFor = (plan: { oew?: number; occupants?: number; max_zfw?: number; max_tow?: number; max_ldw?: number; takeoff?: number; landing?: number },
  plannedPayload: number, aircraftType: string, unit: WeightUnit) => {
  const aircraftConfig = AIRCRAFT_CONFIGS[aircraftType];
  const aircraftMax = aircraftConfig?.maxPayload
    ? (unit === 'KG' ? aircraftConfig.maxPayload : convertWeight(aircraftConfig.maxPayload, 'KG', 'LBS'))
    : undefined;
  return deriveCeiling({
    planned_payload: plannedPayload,
    oew: plan.oew || 0,
    max_zfw: plan.max_zfw || 0,
    max_tow: plan.max_tow || 0,
    max_ldw: plan.max_ldw || 0,
    plan_takeoff: plan.takeoff || 0,
    plan_landing: plan.landing || 0,
    occupants: plan.occupants || 0,
    aircraft_max: aircraftMax
  }, unit) || aircraftPlan(aircraftConfig, unit);
};

export const parseSimBriefData = (data) => {
  const general = data.general || {};
  const origin = data.origin || {};
  const destination = data.destination || {};
  const aircraft = data.aircraft || {};
  const weights = data.weights || {};
  const fuel = data.fuel || {};
  const times = data.times || {};
  const navlog = data.navlog || {};

  // Detect unit from SimBrief
  const unitsRaw = data.params?.units || 'kgs';
  const payloadUnit: WeightUnit = unitsRaw.toLowerCase().includes('lb') ? 'LBS' : 'KG';

  // The payload the OFP was planned with (freight-only plans may only fill "cargo")
  const plannedPayload = num(weights.payload) || num(weights.cargo);

  const resolved = resolveAircraft(aircraft);
  const aircraftType = resolved.type;
  const aircraftConfig = AIRCRAFT_CONFIGS[aircraftType];
  const weightsPlan = {
    oew: num(weights.oew), occupants: num(weights.pax_count_actual || weights.pax_count) * num(weights.pax_weight),
    max_zfw: num(weights.max_zfw), max_tow: num(weights.max_tow), max_ldw: num(weights.max_ldw),
    taxi: num(fuel.taxi), ramp: num(fuel.plan_ramp), takeoff: num(fuel.plan_takeoff), landing: num(fuel.plan_landing)
  };
  const payloadPlan = payloadPlanFor(weightsPlan, plannedPayload, aircraftType, payloadUnit);

  if (!resolved.supported) {
    payloadPlan.messages.push({
      level: 'warning',
      text: `CargoDeck does not support the aircraft in this OFP (${resolved.requested || 'unknown'}) yet, so it is loaded with the ${aircraftConfig.name} layout.`
    });
  }

  // Build route string
  let routeString = '';
  if (navlog.fix && Array.isArray(navlog.fix)) {
    routeString = navlog.fix.map(f => f.ident).join(' ');
  } else {
    routeString = general.route || '';
  }

  return {
    simbrief_ofp_id: general.ofp_id || '',
    flight_number: fullFlightNumber(general.icao_airline, general.flight_number) || `${general.icao_airline || 'GTI'}${Math.floor(Math.random() * 9000 + 1000)}`,
    airline: String(general.icao_airline || '').trim().toUpperCase(),
    registration: String(aircraft.reg || '').trim().toUpperCase(),
    origin: origin.icao_code || '',
    origin_name: origin.name || '',
    destination: destination.icao_code || '',
    destination_name: destination.name || '',
    aircraft_type: aircraftType,
    aircraft_name: aircraft.name || 'Boeing 777F',
    // what the OFP was planned with; informational. How much is loaded comes from payload_plan.
    total_payload: plannedPayload,
    payload_unit: payloadUnit,
    payload_plan: payloadPlan,
    route: routeString,
    flight_time: times.est_time_enroute || '',
    departure_time: times.sched_out || '',
    // the weights and fuel of the OFP, in payload_unit, for the loadsheet
    weights_plan: weightsPlan,
    cruise_altitude: general.initial_altitude || '',
    cost_index: general.costindex || '',
    raw_data: data
  };
};
