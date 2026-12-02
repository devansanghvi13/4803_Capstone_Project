import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { readLocal, writeLocal } from '../shared/localStore';
import { defaultSettings } from './planData';
import type { Plan, Settings } from './planData';

// The Daily plan and the item pages edit the same plans, and every page reads the owner's prediction
// settings, so both live above the routes. Upgrade path: replace the state with the plan and settings API.
type PlanStore = {
  plans: Record<string, Plan>;
  setPlan: (key: string, plan: Plan) => void;
  settings: Settings;
  saveSettings: (settings: Settings) => boolean; // false when the browser blocks storage
};
const PlanContext = createContext<PlanStore | null>(null);

const settingsKey = 'stocksavvy:predictions';
const loadSettings = () =>
  readLocal<Settings>(settingsKey, (value) => {
    const saved = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof Settings, unknown>>;
    const flag = (name: 'events' | 'weather' | 'holidays') => (typeof saved[name] === 'boolean' ? (saved[name] as boolean) : defaultSettings[name]);
    const number = (name: 'radius' | 'buffer', min: number, max: number) =>
      typeof saved[name] === 'number' && Number.isFinite(saved[name]) ? Math.min(max, Math.max(min, saved[name] as number)) : defaultSettings[name];
    return { radius: number('radius', 0.25, 5), events: flag('events'), weather: flag('weather'), holidays: flag('holidays'), buffer: number('buffer', 0, 20) };
  });

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const setPlan = (key: string, plan: Plan) => setPlans(previous => ({ ...previous, [key]: plan }));
  const saveSettings = (next: Settings) => {
    setSettings(next);
    return writeLocal(settingsKey, next);
  };
  return <PlanContext.Provider value={{ plans, setPlan, settings, saveSettings }}>{children}</PlanContext.Provider>;
}

export function usePlans() {
  const store = useContext(PlanContext);
  if (!store) throw new Error('usePlans needs a PlanProvider');
  return store;
}
