import { dateKey, fromKey } from './holidays';

const api = import.meta.env.DEV ? '/api/auth' : (import.meta.env.VITE_API_URL ?? '/api/auth');

// One row per scraped listing. Every detail past the first block is optional: the scraper only fills what
// the source page states, and the API only returns the columns its query selects.
type EventRow = {
  id: string;
  name: string;
  local_date: string;
  venue: string | null;
  venue_lookup_key?: string;
  address?: string;
  city?: string;
  starts_at?: string;
  ends_at?: string;
  timezone?: string;
  price?: string;
  organizer?: string;
  url?: string;
  description?: string;
  last_seen_at?: string;
  lat?: number,
  long?: number;
  distance_apart?: number; // miles, added by GET /events
  distance?: number;
};

export type Showtime = { start: number; end?: number };

export type NearbyEvent = {
  id: string;
  name: string;
  local_date: string;
  venue: string | null;
  address?: string;
  city?: string;
  timezone?: string;
  showtimes: Showtime[];
  distanceMiles?: number;
  price?: string;
  organizer?: string;
  url?: string;
  description?: string;
  lastSeen?: number;
};

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

// Text from a scraped page: keep it only if it is a non-empty string.
function text(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function milesOf(row: EventRow) {
  const miles = row.distance_apart ?? row.distance;
  return typeof miles === 'number' && Number.isFinite(miles) && miles >= 0 ? miles : undefined;
}

// Nearest first. Events with no distance go last, and ties fall back to the first showtime, then the name.
export function byDistance(a: NearbyEvent, b: NearbyEvent) {
  const [da, db] = [a.distanceMiles ?? Infinity, b.distanceMiles ?? Infinity];
  if (da !== db) return da - db;
  const [ta, tb] = [a.showtimes[0]?.start ?? Infinity, b.showtimes[0]?.start ?? Infinity];
  return ta !== tb ? ta - tb : a.name.localeCompare(b.name);
}

export function groupNearbyEvents(rows: EventRow[]): NearbyEvent[] {
  const groups = new Map<string, NearbyEvent>();
  for (const row of rows) {
    const place = row.venue_lookup_key || row.address || (row.venue && [row.venue, row.city].join(' ')) || row.id;
    const key = JSON.stringify([row.local_date, normalize(row.name), normalize(place)]);
    let group = groups.get(key);
    if (!group) {
      group = { id: row.id, name: row.name, local_date: row.local_date, venue: row.venue || row.address || null, showtimes: [] };
      groups.set(key, group);
    }
    // A repeat listing can know something the first one did not, so each detail keeps its first value.
    group.address ||= text(row.address);
    group.city ||= text(row.city);
    group.timezone ||= text(row.timezone);
    group.price ||= text(row.price);
    group.organizer ||= text(row.organizer);
    group.url ||= text(row.url);
    group.description ||= text(row.description);
    const miles = milesOf(row);
    if (miles !== undefined) group.distanceMiles = Math.min(group.distanceMiles ?? miles, miles);
    const seen = Date.parse(row.last_seen_at ?? '');
    if (Number.isFinite(seen)) group.lastSeen = Math.max(group.lastSeen ?? seen, seen);

    // Each end stays with its own start, and an end that is not after its start is dropped as bad data.
    const start = Date.parse(row.starts_at ?? '');
    if (!Number.isFinite(start)) continue;
    const end = Date.parse(row.ends_at ?? '');
    const showtime: Showtime = { start, end: Number.isFinite(end) && end > start ? end : undefined };
    const same = group.showtimes.find(existing => existing.start === start);
    if (same) same.end ??= showtime.end;
    else group.showtimes.push(showtime);
  }
  for (const group of groups.values()) group.showtimes.sort((a, b) => a.start - b.start);
  return [...groups.values()].sort(byDistance);
}

export async function getNearbyEvents(lat: string, long: string, startDate: string, signal: AbortSignal): Promise<NearbyEvent[]> {
  const end = fromKey(startDate);
  end.setDate(end.getDate() + 30); // Looking about a month ahead
  const endDate = dateKey(end);
  const query = new URLSearchParams({ lat, long, start_date: startDate, end_date: endDate });
  const response = await fetch(`${api}/events?${query}`, { credentials: 'include', signal });
  if (!response.ok) throw new Error(`Could not load nearby events (HTTP ${response.status}).`);

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected nearby events response.');

  for (const row of rows){
    console.log(row.starts_at);
  }

  return groupNearbyEvents(rows.filter((row): row is EventRow =>
    typeof row?.id === 'string' && typeof row.name === 'string' &&
    typeof row.local_date === 'string' && row.local_date >= startDate && row.local_date < endDate
  ));
}
