// Turns a SimBrief OFP (the JSON from xml.fetcher.php) into the flight data CargoDeck works with.

import { getAircraftConfig, convertWeight } from './AircraftData';
import { aircraftPlan, deriveCeiling } from './PayloadPlanner';
import type { WeightUnit } from './PayloadPlanner';

const num = (value: unknown) => {
  const n = parseFloat(value as string);
  return Number.isFinite(n) ? n : 0;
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

  const aircraftType = aircraft.icaocode || 'B77F';
  const aircraftConfig = getAircraftConfig(aircraftType);
  const aircraftMax = aircraftConfig?.maxPayload
    ? (payloadUnit === 'KG' ? aircraftConfig.maxPayload : convertWeight(aircraftConfig.maxPayload, 'KG', 'LBS'))
    : undefined;

  const payloadPlan = deriveCeiling({
    planned_payload: plannedPayload,
    oew: num(weights.oew),
    max_zfw: num(weights.max_zfw),
    max_tow: num(weights.max_tow),
    max_ldw: num(weights.max_ldw),
    plan_takeoff: num(fuel.plan_takeoff),
    plan_landing: num(fuel.plan_landing),
    aircraft_max: aircraftMax
  }, payloadUnit) || aircraftPlan(aircraftConfig, payloadUnit);

  // Build route string
  let routeString = '';
  if (navlog.fix && Array.isArray(navlog.fix)) {
    routeString = navlog.fix.map(f => f.ident).join(' ');
  } else {
    routeString = general.route || '';
  }

  return {
    simbrief_ofp_id: general.ofp_id || '',
    flight_number: general.flight_number || `${general.icao_airline || 'GTI'}${Math.floor(Math.random() * 9000 + 1000)}`,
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
    cruise_altitude: general.initial_altitude || '',
    cost_index: general.costindex || '',
    raw_data: data
  };
};
