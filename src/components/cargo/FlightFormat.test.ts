import { describe, it, expect } from 'vitest';
import { epochToDate, formatEtd, formatDuration, documentDate, fullFlightNumber, utcStamp, flightLevel } from './FlightFormat';
import { parseSimBriefData } from './SimBriefParser';

describe('times', () => {
  it('writes the ETD from a Unix time, in UTC', () => {
    expect(formatEtd(1796521500)).toBe('06 Dec 2026 01:45Z');
    expect(formatEtd('1796521500')).toBe('06 Dec 2026 01:45Z');
  });

  it('shows text that is not a Unix time as it is, and nothing for nothing', () => {
    expect(formatEtd('2026-12-06 02:25')).toBe('2026-12-06 02:25');
    expect(formatEtd('')).toBe('');
    expect(formatEtd(undefined)).toBe('');
    expect(epochToDate('12345')).toBeNull();
  });

  it('writes a duration in seconds as HH:MM', () => {
    expect(formatDuration(19418)).toBe('05:24');
    expect(formatDuration('19299')).toBe('05:22');
    expect(formatDuration(3600)).toBe('01:00');
    expect(formatDuration('05:24')).toBe('05:24');
    expect(formatDuration('')).toBe('');
  });

  it('dates a document by the UTC day of departure, not the reader\'s day', () => {
    // 01:45Z on the 6th is still the 5th in the Americas
    expect(documentDate({ departure_time: '1796521500' }, new Date('2026-12-05T20:00:00Z'))).toBe('06 Dec 2026');
    // no schedule: today, in UTC
    expect(documentDate({ departure_time: '' }, new Date('2026-12-05T23:30:00Z'))).toBe('05 Dec 2026');
    expect(documentDate(null, new Date('2026-12-06T00:10:00Z'))).toBe('06 Dec 2026');
  });

  it('stamps in UTC whatever the machine zone is', () => {
    expect(utcStamp(new Date('2026-12-06T01:45:00Z'))).toBe('06 Dec 2026 01:45');
  });
});

describe('flight number', () => {
  it('puts the airline in front of the number', () => {
    expect(fullFlightNumber('AZG', '323')).toBe('AZG323');
    expect(fullFlightNumber('azg', ' 323 ')).toBe('AZG323');
  });
  it('leaves a number that already has letters, and copes with a missing airline', () => {
    expect(fullFlightNumber('AZG', 'AZG323')).toBe('AZG323');
    expect(fullFlightNumber('', '323')).toBe('323');
    expect(fullFlightNumber('AZG', '')).toBe('');
  });
});

describe('the OFP', () => {
  const ofp = {
    general: { icao_airline: 'AZG', flight_number: '323' },
    aircraft: { icaocode: 'B77F', reg: 'n710ck' },
    times: { sched_out: '1796521500', est_time_enroute: '19418' },
    origin: { icao_code: 'KJFK' }, destination: { icao_code: 'EGLL' }
  };
  it('gives the full flight number and the registration', () => {
    const flight = parseSimBriefData(ofp);
    expect(flight.flight_number).toBe('AZG323');
    expect(flight.registration).toBe('N710CK');
    expect(flight.departure_time).toBe('1796521500');
  });
  it('has no registration when the OFP has none', () => {
    expect(parseSimBriefData({ ...ofp, aircraft: { icaocode: 'B77F' } }).registration).toBe('');
  });
});

describe('flightLevel', () => {
  it('turns feet into a flight level', () => {
    expect(flightLevel('31100')).toBe('FL311');
    expect(flightLevel(35000)).toBe('FL350');
    expect(flightLevel('9500')).toBe('FL095');
  });
  it('keeps a value that already is a flight level', () => {
    expect(flightLevel('350')).toBe('FL350');
  });
  it('gives nothing for empty or unreadable input', () => {
    for (const v of ['', undefined, null, 'abc', 0]) expect(flightLevel(v)).toBe('');
  });
});
