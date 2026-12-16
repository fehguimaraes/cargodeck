// The flight as a form: every number CargoDeck takes from the OFP can also be typed, and a SimBrief
// import only fills the form in. Pure functions between the form (text) and the flight data.
//
// Fuel is typed as ramp, taxi and trip burn, the way the OFP gives it:
//   takeoff fuel = ramp - taxi        landing fuel = takeoff - trip burn

import { AIRCRAFT_CONFIGS, convertWeight } from './AircraftData';
import { payloadPlanFor } from './SimBriefParser';
import type { WeightUnit } from './PayloadPlanner';

export interface FlightFields {
  flight_number: string;
  registration: string;
  origin: string;
  destination: string;
  aircraft_type: string;
  payload_unit: WeightUnit;
  oew: string;
  max_zfw: string;
  max_tow: string;
  max_ldw: string;
  ramp: string;
  taxi: string;
  trip: string;
}

export const NUMERIC_FIELDS = ['oew', 'max_zfw', 'max_tow', 'max_ldw', 'ramp', 'taxi', 'trip'] as const;

export const EMPTY_FIELDS: FlightFields = {
  flight_number: '', registration: '', origin: '', destination: '', aircraft_type: 'B77F', payload_unit: 'KG',
  oew: '', max_zfw: '', max_tow: '', max_ldw: '', ramp: '', taxi: '', trip: ''
};

const num = (text: string | number | undefined) => {
  const n = parseFloat(String(text ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const text = (n: number | undefined) => (n && n > 0 ? String(Math.round(n)) : '');

/** The form for a flight that already exists. */
export const fieldsFromFlight = (flight: any): FlightFields => {
  const plan = flight?.weights_plan || {};
  const takeoff = plan.takeoff || 0;
  const ramp = plan.ramp || (takeoff ? takeoff + (plan.taxi || 0) : 0);
  const trip = takeoff && plan.landing ? Math.max(0, takeoff - plan.landing) : 0;
  return {
    flight_number: flight?.flight_number || '',
    registration: flight?.registration || '',
    origin: flight?.origin || '',
    destination: flight?.destination || '',
    aircraft_type: flight?.aircraft_type || 'B77F',
    payload_unit: flight?.payload_unit === 'LBS' ? 'LBS' : 'KG',
    oew: text(plan.oew), max_zfw: text(plan.max_zfw), max_tow: text(plan.max_tow), max_ldw: text(plan.max_ldw),
    ramp: text(ramp), taxi: text(plan.taxi), trip: text(trip)
  };
};

/** The same form with every number converted to the other unit. */
export const convertFields = (fields: FlightFields, to: WeightUnit): FlightFields => {
  if (fields.payload_unit === to) return fields;
  const next: FlightFields = { ...fields, payload_unit: to };
  for (const key of NUMERIC_FIELDS) {
    const n = num(fields[key]);
    next[key] = n ? String(Math.round(convertWeight(n, fields.payload_unit, to))) : '';
  }
  return next;
};

/** Is there enough to give the flight its own weights and fuel? */
export const hasWeights = (fields: FlightFields) => num(fields.oew) > 0 && (num(fields.max_zfw) > 0 || num(fields.max_tow) > 0 || num(fields.max_ldw) > 0);

/**
 * The flight data for this form. `previous` is the flight being edited: what the form does not
 * hold (route, times, names, the OFP itself) is kept while the airports and aircraft stay the same.
 */
export const applyFields = (fields: FlightFields, previous?: any): any => {
  const config = AIRCRAFT_CONFIGS[fields.aircraft_type];
  const unit = fields.payload_unit;
  const origin = fields.origin.trim().toUpperCase();
  const destination = fields.destination.trim().toUpperCase();
  const sameRoute = !!previous && previous.origin === origin && previous.destination === destination;
  const sameAircraft = !!previous && previous.aircraft_type === fields.aircraft_type;

  const ramp = num(fields.ramp), taxi = num(fields.taxi), trip = num(fields.trip);
  const takeoff = ramp > 0 ? Math.max(0, ramp - taxi) : 0;
  const landing = takeoff > 0 ? Math.max(0, takeoff - trip) : 0;
  const weights_plan = {
    oew: num(fields.oew), occupants: previous?.weights_plan?.occupants || 0,
    max_zfw: num(fields.max_zfw), max_tow: num(fields.max_tow), max_ldw: num(fields.max_ldw),
    taxi, ramp, takeoff, landing
  };
  const withWeights = hasWeights(fields);
  const totalPayload = previous?.total_payload || 0;
  const payload_plan = payloadPlanFor(withWeights ? weights_plan : {}, totalPayload, fields.aircraft_type, unit);
  // a flight typed by hand has no OFP payload: say where the ceiling comes from instead of blaming the OFP
  if (withWeights && totalPayload <= 0) {
    payload_plan.messages = payload_plan.messages.map(m => (m.text.startsWith('The OFP has no payload')
      ? { level: 'info' as const, text: 'The ceiling comes from the weights and fuel of the flight (the weight limits minus the empty weight and the fuel). Change them in Edit flight to carry more or less.' }
      : m));
  }

  return {
    ...(previous || {}),
    flight_number: fields.flight_number.trim().toUpperCase() || previous?.flight_number || `CGO${Math.floor(Math.random() * 9000 + 1000)}`,
    registration: fields.registration.trim().toUpperCase(),
    origin,
    destination,
    origin_name: sameRoute || previous?.origin === origin ? previous?.origin_name || '' : '',
    destination_name: sameRoute || previous?.destination === destination ? previous?.destination_name || '' : '',
    aircraft_type: fields.aircraft_type,
    aircraft_name: sameAircraft ? previous?.aircraft_name || config?.name : config?.name || fields.aircraft_type,
    payload_unit: unit,
    total_payload: totalPayload,
    payload_plan,
    route: sameRoute ? previous?.route || '' : '',
    flight_time: sameRoute ? previous?.flight_time || '' : '',
    departure_time: previous?.departure_time || '',
    weights_plan: withWeights || ramp > 0 ? weights_plan : undefined
  };
};

/** What the form takes from a SimBrief import (the fields, not yet applied to the flight). */
export const fieldsFromImport = (imported: any, current: FlightFields): FlightFields => ({
  ...fieldsFromFlight(imported),
  // a flight number or registration the OFP lacks stays as typed
  flight_number: imported.flight_number || current.flight_number,
  registration: imported.registration || current.registration
});
