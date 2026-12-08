import { authFetch } from '../login/sessionGuard';

const api = import.meta.env.DEV ? '/api/auth' : (import.meta.env.VITE_API_URL ?? '/api/auth');

const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
type Weekday = (typeof weekdays)[number];
type StoreHours = Record<`${Weekday}_${'open' | 'close'}`, string | null>;

export type StoreDetails = StoreHours & {
  store_name: string;
  store_address: string;
  store_lat: string | null;
  store_lon: string | null;
};

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export async function getStoreDetails(signal?: AbortSignal): Promise<StoreDetails> {
  const response = await authFetch(`${api}/store/details`, { signal });
  if (!response.ok) {
    throw new Error(`Could not load store details (HTTP ${response.status}).`);
  }

  const store = await response.json();
  if (
    typeof store?.store_name !== 'string' ||
    typeof store.store_address !== 'string' ||
    !isNullableString(store.store_lat) ||
    !isNullableString(store.store_lon) ||
    !weekdays.every(day => isNullableString(store[`${day}_open`]) && isNullableString(store[`${day}_close`]))
  ) {
    throw new Error('Unexpected store details response.');
  }
  return store;
}
