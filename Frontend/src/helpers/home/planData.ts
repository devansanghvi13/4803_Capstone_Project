// Plan data shared by the Daily plan, Predictions and the item detail page.
// Once homeData loads POST /forecast/week, applyForecast swaps the sample items for the model's product
// categories and their predicted quantities. Drivers and "forecast vs actual" history are still placeholder.
import { dateKey } from '../calendar/holidays';
import type { DayForecast, WeekForecast } from './forecastAPI';

export type Confidence = 'Low' | 'Medium' | 'High';
export type Effect = { key: 'gt' | 'rain' | 'sun'; pct: number; miles?: number }; // miles: how far away an event is
export type Item = {
  name: string;
  unit: string;
  base: number; // quantity for a Saturday; other days scale from it
  confidence: Confidence;
  effects: Effect[]; // what moves today's number, in percent
  note?: string; // a driver that is not an event or weather
  reason: string;
};

export const effectInfo = {
  gt: { short: 'GT game', label: 'GT home football, 0.8 mi', group: 'events' },
  rain: { short: 'Rain', label: 'Rain likely after 11 AM', group: 'weather' },
  sun: { short: 'Sun', label: 'Sunny and mild', group: 'weather' }, // used by the landing demo's sunny day
} as const;

// What the owner tunes on the Predictions page. Upgrade path: these become inputs to the forecast API.
export type Settings = {
  radius: number; // miles: events farther away than this are left out
  events: boolean;
  weather: boolean;
  holidays: boolean;
  buffer: number; // percent added on top, for owners who would rather have extra than run out
};
export const defaultSettings: Settings = { radius: 1, events: true, weather: true, holidays: true, buffer: 0 };

// The effects that count under these settings
export const activeEffects = (item: Item, settings: Settings) =>
  item.effects.filter(effect => settings[effectInfo[effect.key].group] && (effect.miles === undefined || effect.miles <= settings.radius));

// `let`: applyForecast replaces it, and every importer sees the new list (ES module live binding).
export let sampleItems = ([
  { name: 'Butter croissant', unit: 'pieces', base: 42, confidence: 'High', effects: [{ key: 'gt', pct: 15, miles: 0.8 }, { key: 'rain', pct: -8 }], reason: 'Home games have brought more morning customers on similar Saturdays.' },
  { name: 'Almond croissant', unit: 'pieces', base: 18, confidence: 'Low', effects: [{ key: 'rain', pct: -8 }], note: 'Few similar days', reason: 'There are only a few comparable days for this item.' },
  { name: 'Blueberry muffin', unit: 'pieces', base: 30, confidence: 'Medium', effects: [{ key: 'gt', pct: 10, miles: 0.8 }], reason: 'Muffin sales have picked up before nearby afternoon games.' },
  { name: 'Chocolate chip cookie', unit: 'pieces', base: 48, confidence: 'High', effects: [{ key: 'gt', pct: 20, miles: 0.8 }], reason: 'Cookies have sold consistently on past game days.' },
  { name: 'Banana bread', unit: 'slices', base: 24, confidence: 'Medium', effects: [], note: 'Saturday pattern', reason: 'The suggested quantity follows a typical Saturday morning.' },
  { name: 'Breakfast sandwich', unit: 'pieces', base: 36, confidence: 'Medium', effects: [{ key: 'rain', pct: -12 }, { key: 'gt', pct: 6, miles: 0.8 }], reason: 'Rain in the morning has coincided with fewer breakfast orders.' },
] as Item[]).sort((a, b) => a.name.localeCompare(b.name)); // alphabetical everywhere

// The model's predictions, by category then date. Undefined until the forecast loads.
let live: Record<string, Map<string, DayForecast>> | undefined;
const liveDay = (item: Item, day: Date) => live?.[item.name]?.get(dateKey(day));

export function applyForecast(forecast: WeekForecast) {
  const entries = Object.entries(forecast.forecasts).filter(([, days]) => days.length > 0);
  if (!entries.length) return;
  live = Object.fromEntries(entries.map(([category, days]) => [category, new Map(days.map(day => [day.date, day]))]));
  const averageWeekday = weekdayFactor.reduce((sum, factor) => sum + factor, 0) / weekdayFactor.length;
  sampleItems = entries
    .map(([category, days]): Item => ({
      name: category,
      unit: 'units',
      // Only used for days the model did not cover (past days): the usual weekday pattern around its average
      base: days.reduce((sum, day) => sum + day.qty, 0) / days.length / averageWeekday,
      confidence: days[0].confidence,
      effects: [],
      reason: 'Predicted by our model from recent sales, the day of the week and the weather forecast.',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The confidence for one day: the model's when it covers the day, otherwise the item's
export const confidenceOn = (item: Item, day: Date): Confidence => liveDay(item, day)?.confidence ?? item.confidence;

export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const itemFromSlug = (slug?: string) => sampleItems.find(item => slugOf(item.name) === slug);

// The sentence under a number. When the owner's settings leave out the factors it leans on, say so.
export const whyText = (item: Item, settings: Settings = defaultSettings) =>
  item.effects.length > 0 && activeEffects(item, settings).length === 0
    ? 'Your settings leave out the events and weather that would move this number, so it follows the usual weekday pattern.'
    : item.reason;

export const confidenceLevel: Record<Confidence, number> = { Low: 1, Medium: 2, High: 3 };

// Weeks run Monday to Sunday. The owner can look at the current week and next week.
export const mondayOf = (day: Date) => {
  const monday = new Date(day);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return monday;
};
export function latestWeekStart(now: Date) {
  const start = mondayOf(now);
  start.setDate(start.getDate() + 7);
  return start;
}
export const weekDays = (start: Date) =>
  Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });

const weekdayFactor = [0.85, 0.7, 0.7, 0.75, 0.85, 0.95, 1]; // Sunday to Saturday
const effectSum = (effects: Effect[]) => effects.reduce((all, effect) => all + effect.pct, 0) / 100;
// What a usual weekday sells, before events and weather. With every factor included the total is exactly base x weekday.
// When the model covers the day, its prediction is the baseline (live items have no effects on top).
const baselineOf = (item: Item, day: Date) =>
  liveDay(item, day)?.qty ?? (item.base * weekdayFactor[day.getDay()]) / (1 + effectSum(item.effects));
export const recommended = (item: Item, day: Date, settings: Settings = defaultSettings) =>
  Math.round(baselineOf(item, day) * (1 + effectSum(activeEffects(item, settings))) * (1 + settings.buffer / 100));

// Plans are kept per day: what the owner typed, whether it is confirmed, and logged overrides.
export type Plan = {
  quantities: Record<string, string>;
  confirmed: boolean;
  overrides?: Record<string, { reason: string; note: string }>;
};
export const emptyPlan: Plan = { quantities: {}, confirmed: false };

// "How we got to N": a baseline plus what each event or weather effect added or took away.
export function breakdown(item: Item, day: Date, settings: Settings = defaultSettings) {
  const total = recommended(item, day, settings);
  const baseline = Math.round(baselineOf(item, day));
  const rows: { label: string; delta: number }[] = activeEffects(item, settings).map(effect => ({ label: effectInfo[effect.key].label, delta: Math.round((baseline * effect.pct) / 100) }));
  if (settings.buffer > 0) rows.push({ label: `Your buffer, ${settings.buffer}%`, delta: 0 });
  if (rows.length) rows[rows.length - 1].delta += total - baseline - rows.reduce((all, row) => all + row.delta, 0); // rows add up exactly
  return { baseline, rows, total };
}

export const likelyRange = (item: Item, day: Date, settings: Settings = defaultSettings) => {
  const model = liveDay(item, day);
  if (model) {
    const scale = 1 + settings.buffer / 100;
    return [Math.round(model.low * scale), Math.round(model.high * scale)] as const;
  }
  const total = recommended(item, day, settings);
  const spread = { High: 0.1, Medium: 0.15, Low: 0.25 }[item.confidence];
  return [Math.round(total * (1 - spread)), Math.round(total * (1 + spread))] as const;
};

function seeded(text: string) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export type PastDay = { date: Date; made: number; sold: number; soldOut: boolean };

// The last 8 same weekdays, oldest first. Made-up but stable: the same item always gets the same history.
export function history(item: Item, day: Date): PastDay[] {
  const random = seeded(item.name);
  const target = recommended(item, day);
  const soldOutAt = Math.floor(random() * 8);
  return Array.from({ length: 8 }, (_, index) => {
    const date = new Date(day);
    date.setDate(day.getDate() - 7 * (8 - index));
    const made = Math.max(1, Math.round(target * (0.88 + 0.24 * random())));
    const soldOut = index === soldOutAt;
    const sold = soldOut ? made : Math.max(0, Math.round(made * (0.86 + 0.22 * random())));
    return { date, made, sold, soldOut };
  });
}

// Three past days that looked like today, with what the weather did.
export function similarDays(item: Item, past: PastDay[]) {
  const event = item.effects.some(effect => effect.key === 'gt') ? 'GT home game' : 'Regular day';
  return [6, 3, 1].map((index, row) => ({ ...past[index], label: `${event}, ${row === 1 ? 'rain' : 'clear'}` }));
}

// Sample factors for the demo shop. `quiet` marks a factor that is not changing the plan today. Upgrade path: the weather, local events and holiday feeds.
export const factors = [
  { label: 'Weather', title: 'Sunny and mild \u00b7 64\u00b0F', detail: 'Clear all day \u00b7 5% chance of rain' },
  { label: 'Local event', title: 'GT home football', detail: '0.8 mi \u00b7 kickoff 3:30 PM' },
  { label: 'Campus', title: 'Georgia Tech in session', detail: 'Normal student traffic', quiet: true },
  { label: 'Holiday', title: 'No holiday today', detail: 'No holiday effect', quiet: true },
];

// What a day's plan adds up to against a usual day, and what accounts for the difference. The Daily plan
// and the landing demo both read this, so they always agree. `quantityOf` is what the owner will actually prep.
export function planSummary(items: Item[], day: Date, settings: Settings, quantityOf: (item: Item) => number = item => recommended(item, day, settings)) {
  const rows = items.map(item => ({ item, ...breakdown(item, day, settings) }));
  const usualTotal = rows.reduce((sum, row) => sum + row.baseline, 0);
  const planTotal = rows.reduce((sum, row) => sum + quantityOf(row.item), 0);
  const pct = usualTotal ? Math.round(((planTotal - usualTotal) / usualTotal) * 100) : 0;
  const lifts = Object.entries(effectInfo)
    .map(([key, info]) => ({ info, units: rows.reduce((sum, row) => { const effect = activeEffects(row.item, settings).find(e => e.key === key); return sum + (effect ? Math.round((row.baseline * effect.pct) / 100) : 0); }, 0) }))
    .filter(lift => lift.units !== 0);
  const drivers = lifts.length ? lifts.map(lift => `${lift.info.short} ${lift.units > 0 ? 'adds' : 'takes off'} about ${Math.abs(lift.units)}`).join('. ') + '.' : 'No events or weather are moving the plan.';
  return { rows, usualTotal, planTotal, pct, lifts, drivers };
}
