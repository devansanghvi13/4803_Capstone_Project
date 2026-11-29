// Sample plan data shared by the Daily plan and the item detail page.
// Everything here is placeholder: upgrade path is the forecast API (per-day quantities, drivers,
// history) plus the sales history for "forecast vs actual".

export type Confidence = 'Low' | 'Medium' | 'High';
export type Effect = { key: 'gt' | 'rain'; pct: number };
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
  gt: { short: 'GT game', label: 'GT home football, 0.8 mi' },
  rain: { short: 'Rain', label: 'Rain likely after 11 AM' },
};

export const sampleItems = ([
  { name: 'Butter croissant', unit: 'pieces', base: 42, confidence: 'High', effects: [{ key: 'gt', pct: 15 }, { key: 'rain', pct: -8 }], reason: 'Home games have brought more morning customers on similar Saturdays.' },
  { name: 'Almond croissant', unit: 'pieces', base: 18, confidence: 'Low', effects: [{ key: 'rain', pct: -8 }], note: 'Few similar days', reason: 'There are only a few comparable days for this item.' },
  { name: 'Blueberry muffin', unit: 'pieces', base: 30, confidence: 'Medium', effects: [{ key: 'gt', pct: 10 }], reason: 'Muffin sales have picked up before nearby afternoon games.' },
  { name: 'Chocolate chip cookie', unit: 'pieces', base: 48, confidence: 'High', effects: [{ key: 'gt', pct: 20 }], reason: 'Cookies have sold consistently on past game days.' },
  { name: 'Banana bread', unit: 'slices', base: 24, confidence: 'Medium', effects: [], note: 'Saturday pattern', reason: 'The suggested quantity follows a typical Saturday morning.' },
  { name: 'Breakfast sandwich', unit: 'pieces', base: 36, confidence: 'Medium', effects: [{ key: 'rain', pct: -12 }, { key: 'gt', pct: 6 }], reason: 'Rain in the morning has coincided with fewer breakfast orders.' },
] as Item[]).sort((a, b) => a.name.localeCompare(b.name)); // alphabetical everywhere

export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const itemFromSlug = (slug?: string) => sampleItems.find(item => slugOf(item.name) === slug);

export const driversText = (item: Item) =>
  [...item.effects.map(effect => `${effectInfo[effect.key].short} ${effect.pct > 0 ? '+' : '−'}${Math.abs(effect.pct)}%`), ...(item.note ? [item.note] : [])].join(' · ');

export const confidenceLevel: Record<Confidence, number> = { Low: 1, Medium: 2, High: 3 };

const weekdayFactor = [0.85, 0.7, 0.7, 0.75, 0.85, 0.95, 1]; // Sunday to Saturday
export const recommended = (item: Item, day: Date) => Math.round(item.base * weekdayFactor[day.getDay()]);

// Plans are kept per day: what the owner typed, whether it is confirmed, and logged overrides.
export type Plan = {
  quantities: Record<string, string>;
  confirmed: boolean;
  overrides?: Record<string, { reason: string; note: string }>;
};
export const emptyPlan: Plan = { quantities: {}, confirmed: false };

// "How we got to N": a baseline plus what each event or weather effect added or took away.
export function breakdown(item: Item, day: Date) {
  const total = recommended(item, day);
  const sum = item.effects.reduce((all, effect) => all + effect.pct, 0) / 100;
  const baseline = Math.round(total / (1 + sum));
  const rows = item.effects.map(effect => ({ label: effectInfo[effect.key].label, delta: Math.round((baseline * effect.pct) / 100) }));
  if (rows.length) rows[rows.length - 1].delta += total - baseline - rows.reduce((all, row) => all + row.delta, 0); // rows add up exactly
  return { baseline, rows, total };
}

export const likelyRange = (item: Item, day: Date) => {
  const total = recommended(item, day);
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
