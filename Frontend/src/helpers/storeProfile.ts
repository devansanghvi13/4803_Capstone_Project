import { useEffect, useState } from 'react';
import { readLocal, writeLocal } from './localStore';

// The store details the Privacy page says we keep: name, menu items, address, and hours. Menu and hours
// are no longer edited in Settings; they will come from the POS, so these fields keep their defaults for now.
export type DayHours = { open: boolean; from: string; to: string };
export type StoreKind = '' | 'restaurant' | 'cafe' | 'doughnut' | 'other';
export type StoreProfile = {
  name: string;
  kind: StoreKind;
  address: string;
  hours: DayHours[]; // Indexed like Date.getDay(): 0 is Sunday.
  menu: string[];
};

export const storeKinds: { value: Exclude<StoreKind, ''>; label: string }[] = [
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'cafe', label: 'Café' },
  { value: 'doughnut', label: 'Doughnut shop' },
  { value: 'other', label: 'Something else' },
];

export const dayNames = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const key = 'stocksavvy:store';
const timePattern = /^\d{2}:\d{2}$/;

export const defaultProfile: StoreProfile = {
  name: '',
  kind: '',
  address: '',
  hours: dayNames.map(() => ({ open: true, from: '07:00', to: '15:00' })),
  menu: [],
};

function normalizeDay(value: unknown, fallback: DayHours): DayHours {
  if (!value || typeof value !== 'object') return fallback;
  const day = value as Partial<DayHours>;
  return {
    open: typeof day.open === 'boolean' ? day.open : fallback.open,
    from:
      typeof day.from === 'string' && timePattern.test(day.from)
        ? day.from
        : fallback.from,
    to:
      typeof day.to === 'string' && timePattern.test(day.to)
        ? day.to
        : fallback.to,
  };
}

function normalizeProfile(value: unknown): StoreProfile {
  if (!value || typeof value !== 'object') return defaultProfile;
  const saved = value as Partial<Record<keyof StoreProfile, unknown>>;
  const hours = Array.isArray(saved.hours) ? saved.hours : [];
  return {
    name: typeof saved.name === 'string' ? saved.name : '',
    kind: storeKinds.some((k) => k.value === saved.kind)
      ? (saved.kind as StoreKind)
      : '',
    address: typeof saved.address === 'string' ? saved.address : '',
    hours: defaultProfile.hours.map((fallback, i) =>
      normalizeDay(hours[i], fallback),
    ),
    menu: Array.isArray(saved.menu)
      ? saved.menu.filter((item): item is string => typeof item === 'string')
      : [],
  };
}

export function loadProfile() {
  return readLocal(key, normalizeProfile);
}

// The store as the signed-in pages show it; it follows saves made in Settings.
const changed = 'stocksavvy:store-changed';
export function useStoreProfile() {
  const [profile, setProfile] = useState(loadProfile);
  useEffect(() => {
    const sync = () => setProfile(loadProfile());
    window.addEventListener(changed, sync);
    return () => window.removeEventListener(changed, sync);
  }, []);
  return profile;
}

// Where the store is in its day, from the hours saved in Settings.
export function openStatus(profile: StoreProfile, now: Date) {
  const hours = profile.hours[now.getDay()];
  if (!hours.open) return 'Closed today';
  const at = (time: string) => {
    const [hour, minute] = time.split(':').map(Number);
    const date = new Date(now);
    date.setHours(hour, minute, 0, 0);
    return date;
  };
  const opens = at(hours.from);
  const minutesLeft = Math.round((at(hours.to).getTime() - now.getTime()) / 60000);
  if (now < opens) return `Opens at ${opens.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
  if (minutesLeft <= 0) return 'Closed for the day';
  return `Closes in ${minutesLeft >= 60 ? Math.floor(minutesLeft / 60) + ' h ' : ''}${minutesLeft % 60} min`;
}

export function saveProfile(profile: StoreProfile) {
  const saved = writeLocal(key, profile);
  if (saved) window.dispatchEvent(new Event(changed)); // the sidebar and titles pick up the new name
  return saved;
}
