import { useSyncExternalStore } from 'react';
import type { StoreDetails } from '../home/storeDataAPI';
import { readLocal, writeLocal } from '../shared/localStore';

export type DayHours = { open: boolean; from: string; to: string };
export type StoreKind = '' | 'restaurant' | 'cafe' | 'doughnut' | 'other';
export type StoreProfile = {
  name: string;
  kind: StoreKind;
  address: string;
  latitude: string | null;
  longitude: string | null;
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
] as const;

const key = 'stocksavvy:store';
const timePattern = /^\d{2}:\d{2}$/;

export const defaultProfile: StoreProfile = {
  name: '',
  kind: '',
  address: '',
  latitude: null,
  longitude: null,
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
    latitude: typeof saved.latitude === 'string' ? saved.latitude : null,
    longitude: typeof saved.longitude === 'string' ? saved.longitude : null,
    hours: defaultProfile.hours.map((fallback, i) =>
      normalizeDay(hours[i], fallback),
    ),
    menu: Array.isArray(saved.menu)
      ? saved.menu.filter((item): item is string => typeof item === 'string')
      : [],
  };
}

let profile = readLocal(key, normalizeProfile);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function loadProfile() {
  return profile;
}

export function saveStoreProfile(store: StoreDetails) {
  const hours = dayNames.map((day): DayHours => {
    const weekday = day.toLowerCase() as Lowercase<typeof day>;
    const opens = store[`${weekday}_open`];
    const closes = store[`${weekday}_close`];
    return {
      open: opens !== null && closes !== null,
      from: opens?.slice(0, 5) ?? '',
      to: closes?.slice(0, 5) ?? '',
    };
  });

  profile = {
    ...profile,
    name: store.store_name,
    address: store.store_address,
    latitude: store.store_lat,
    longitude: store.store_lon,
    hours,
  };
  writeLocal(key, profile);
  listeners.forEach(listener => listener());
}

export function clearStoreProfile() {
  profile = defaultProfile;
  writeLocal(key, null);
  listeners.forEach(listener => listener());
}

export function useStoreProfile() {
  return useSyncExternalStore(subscribe, loadProfile);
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
