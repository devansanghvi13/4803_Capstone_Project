import type { NearbyEvent, Showtime } from './eventsAPI';

// Date and time wording for the calendar. Event times come from scraped pages, so every zone is checked
// before it reaches Intl, and a bad zone falls back to the store's, then to UTC.
export const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
export const shortDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const monthTitle = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const dayOnly = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(zone: string, kind: 'clock' | 'day' | 'zone' | 'weekday') {
  const key = `${kind}|${zone}`;
  let found = formatters.get(key);
  if (!found) {
    const options: Record<typeof kind, Intl.DateTimeFormatOptions> = {
      clock: { hour: 'numeric', minute: '2-digit', hour12: true },
      day: { year: 'numeric', month: '2-digit', day: '2-digit' },
      zone: { timeZoneName: 'short' },
      weekday: { weekday: 'short' },
    };
    found = new Intl.DateTimeFormat('en-US', { ...options[kind], timeZone: zone });
    formatters.set(key, found);
  }
  return found;
}

function validZone(zone?: string) {
  if (!zone) return undefined;
  try {
    formatter(zone, 'clock');
    return zone;
  } catch {
    return undefined;
  }
}

export function eventZone(event: NearbyEvent, storeZone?: string) {
  return validZone(event.timezone) ?? validZone(storeZone) ?? 'UTC';
}

function clock(ms: number, zone: string) {
  const parts = Object.fromEntries(formatter(zone, 'clock').formatToParts(ms).map(({ type, value }) => [type, value]));
  return { time: `${parts.hour}:${parts.minute}`, period: (parts.dayPeriod ?? '').toUpperCase() };
}

// Whole calendar days since the epoch, as the clock on the wall shows them in that zone.
function dayNumber(ms: number, zone: string) {
  const parts = Object.fromEntries(formatter(zone, 'day').formatToParts(ms).map(({ type, value }) => [type, value]));
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 864e5;
}

// "7:00 PM", "7:00 – 10:00 PM", "11:30 AM – 2:00 PM", "7:00 PM – 1:00 AM (next day)", "Fri 7:00 PM – Sun 5:00 PM"
export function showtimeText(show: Showtime, zone: string) {
  const start = clock(show.start, zone);
  if (show.end === undefined) return `${start.time} ${start.period}`;
  const end = clock(show.end, zone);
  const days = dayNumber(show.end, zone) - dayNumber(show.start, zone);
  if (days === 0) {
    return start.period === end.period
      ? `${start.time} – ${end.time} ${end.period}`
      : `${start.time} ${start.period} – ${end.time} ${end.period}`;
  }
  const range = `${start.time} ${start.period} – ${end.time} ${end.period}`;
  if (days === 1) return `${range} (next day)`;
  const weekday = (ms: number) => formatter(zone, 'weekday').format(ms);
  return `${weekday(show.start)} ${start.time} ${start.period} – ${weekday(show.end)} ${end.time} ${end.period}`;
}

// "2 h 15 min"; empty when there is no end or the event runs a day or more.
export function durationText(show: Showtime) {
  if (show.end === undefined) return '';
  const minutes = Math.round((show.end - show.start) / 60000);
  if (minutes < 1 || minutes >= 24 * 60) return '';
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
}

// "EST" for an event in another zone than the store, and "UTC" when no zone is known at all.
export function zoneLabel(event: NearbyEvent, storeZone?: string) {
  const own = validZone(event.timezone);
  const store = validZone(storeZone);
  const first = event.showtimes[0];
  if (!first || (own && (!store || own === store))) return '';
  if (!own && store) return '';
  const zone = own ?? 'UTC';
  return formatter(zone, 'zone').formatToParts(first.start).find(part => part.type === 'timeZoneName')?.value ?? '';
}

export function formatMiles(miles?: number) {
  if (miles === undefined) return '';
  return miles < 0.1 ? '<0.1 mi' : `${miles.toFixed(1)} mi`;
}

export function formatUpdated(ms?: number) {
  return ms === undefined ? '' : dayOnly.format(ms);
}

// Links come from scraped pages: only a plain web address is allowed through.
export function safeLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return { href: url.href, host: url.hostname.replace(/^www\./, '') };
  } catch {
    return undefined;
  }
}

export function mapsLink(event: NearbyEvent) {
  const place = [...new Set([event.venue, event.address].filter(Boolean))].join(', ');
  if (!place) return undefined;
  const query = event.city && !place.includes(event.city) ? `${place}, ${event.city}` : place;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// The words under an event in "Coming up": when it starts, where, and how far.
export function nearbyDetail(event: NearbyEvent, storeZone?: string) {
  const first = event.showtimes[0];
  return [
    first && showtimeText(first, eventZone(event, storeZone)),
    event.venue,
    formatMiles(event.distanceMiles),
  ].filter(Boolean).join(' · ');
}
