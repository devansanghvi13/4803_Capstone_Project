import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Plan } from './planData';

// The Daily plan and the item pages edit the same plans, so they live above the routes.
// Upgrade path: replace the state with the plan API.
type PlanStore = { plans: Record<string, Plan>; setPlan: (key: string, plan: Plan) => void };
const PlanContext = createContext<PlanStore | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const setPlan = (key: string, plan: Plan) => setPlans(previous => ({ ...previous, [key]: plan }));
  return <PlanContext.Provider value={{ plans, setPlan }}>{children}</PlanContext.Provider>;
}

export function usePlans() {
  const store = useContext(PlanContext);
  if (!store) throw new Error('usePlans needs a PlanProvider');
  return store;
}
