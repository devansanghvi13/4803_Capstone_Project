import { readLocal, writeLocal } from './localStore';

// The signed-in pages sit on a painted sky. The owner can pick another one, or plain cream.
// It is kept in this browser for now; upgrade path: save it with the account's preferences.
export const backgrounds = [
  { id: 'cream', label: 'Default', image: '' },
  { id: 'sky', label: 'Pastel sky', image: '/images/cloud-sky.svg' },
] as const;
export type BackgroundId = (typeof backgrounds)[number]['id'];

const key = 'stocksavvy:background';

export const loadBackground = () =>
  readLocal<BackgroundId>(key, (value) => backgrounds.find((b) => b.id === value)?.id ?? 'cream');

// The pages read the choice from the root element (see the [data-background] rules in home.css).
export function applyBackground(id: BackgroundId) {
  document.documentElement.dataset.background = id;
}

export function saveBackground(id: BackgroundId) {
  applyBackground(id);
  return writeLocal(key, id);
}
