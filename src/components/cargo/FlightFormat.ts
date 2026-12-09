// How flight data is written on screen and on the documents. Everything is UTC: the manifest and
// the NOTOC carry Zulu times, and a flight that leaves at 02:25Z on the 6th is dated the 6th even
// when the person reading it is still on the 5th.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/** A Unix time in seconds (a number, or the digits SimBrief sends as text), as a Date. Otherwise null. */
export const epochToDate = (value: unknown): Date | null => {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d{9,11}$/.test(value.trim()) ? Number(value) : NaN;
  return Number.isFinite(n) && n > 1e9 ? new Date(n * 1000) : null;
};

export const utcDay = (date: Date) => `${pad(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
export const utcClock = (date: Date) => `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;

/** "06 Dec 2026 02:25" in UTC. */
export const utcStamp = (date: Date) => `${utcDay(date)} ${utcClock(date)}`;

/** The scheduled departure for a document: "06 Dec 2026 02:25Z". Text that is not a Unix time is shown as it is. */
export const formatEtd = (value: unknown): string => {
  const date = epochToDate(value);
  if (date) return `${utcStamp(date)}Z`;
  return typeof value === 'string' ? value : '';
};

/** Block or flight time given in seconds (19418) or as HH:MM, written HH:MM to the nearest minute (05:24). */
export const formatDuration = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '';
  const text = String(value);
  if (text.includes(':')) return text;
  const seconds = Number(text);
  if (!Number.isFinite(seconds)) return text;
  const minutes = Math.round(seconds / 60);
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
};

/** The date a document carries: the day of departure in UTC, or today (UTC) when there is no schedule. */
export const documentDate = (flightData: { departure_time?: unknown } | null | undefined, now = new Date()): string =>
  utcDay(epochToDate(flightData?.departure_time) ?? now);

/** SimBrief gives the airline and the flight number apart ("AZG", "323"): the flight is AZG323. */
export const fullFlightNumber = (airline: unknown, number: unknown): string => {
  const a = String(airline || '').trim().toUpperCase();
  const n = String(number || '').trim().toUpperCase();
  if (!n) return '';
  if (/^[A-Z]/.test(n) || !a) return n;
  return `${a}${n}`;
};

/**
 * A cruise altitude as a flight level. SimBrief gives the altitude in feet ("31100" is FL311); a
 * value under 1000 is taken as a flight level already. Empty or unreadable input gives "".
 */
export const flightLevel = (altitude: unknown): string => {
  const n = Number(String(altitude ?? '').trim());
  if (!Number.isFinite(n) || n <= 0) return '';
  const level = n >= 1000 ? Math.round(n / 100) : Math.round(n);
  return `FL${String(level).padStart(3, '0')}`;
};
