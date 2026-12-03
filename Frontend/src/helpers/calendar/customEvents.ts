import { useSyncExternalStore } from 'react';
import { readLocal, writeLocal } from '../shared/localStore';

// Events the owner adds to the calendar themselves (a market next door, a catering order, a school
// fair), each with how much they expect it to move the day. Kept in this browser like the store
// details; upgrade path: save them with the account so the forecast can use them.
export const impacts = ['low', 'medium', 'high'] as const;
export type Impact = (typeof impacts)[number];
export const impactLabel: Record<Impact, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export type CustomEvent = { id: string; date: string; name: string; impact: Impact };

export const maxEventName = 60;
const key = 'stocksavvy:events';
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function normalize(value: unknown): CustomEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): CustomEvent[] => {
    if (!entry || typeof entry !== 'object') return [];
    const { id, date, name, impact } = entry as Partial<Record<keyof CustomEvent, unknown>>;
    if (typeof id !== 'string' || typeof date !== 'string' || !datePattern.test(date)) return [];
    if (typeof name !== 'string' || !name.trim()) return [];
    return [{ id, date, name: name.trim().slice(0, maxEventName), impact: impacts.includes(impact as Impact) ? (impact as Impact) : 'medium' }];
  });
}

let events = readLocal(key, normalize);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// Every change goes through here: keep it in memory, try to save it, tell the pages.
// Returns false when the browser would not save it (it still shows until the page reloads).
function commit(next: CustomEvent[]) {
  events = next;
  const saved = writeLocal(key, events);
  listeners.forEach(listener => listener());
  return saved;
}

export function addEvent(date: string, name: string, impact: Impact) {
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return commit([...events, { id, date, name: name.trim().slice(0, maxEventName), impact }]);
}

export function setEventImpact(id: string, impact: Impact) {
  return commit(events.map(event => (event.id === id ? { ...event, impact } : event)));
}

export function removeEvent(id: string) {
  return commit(events.filter(event => event.id !== id));
}

export function useCustomEvents() {
  return useSyncExternalStore(subscribe, () => events);
}
