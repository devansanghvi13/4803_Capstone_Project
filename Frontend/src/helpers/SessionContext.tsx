import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useRestoreAuthSession } from './auth';

// The session is checked once when the app opens and shared by every page, so moving between
// pages never waits on it again.
const SessionContext = createContext<ReturnType<typeof useRestoreAuthSession> | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useRestoreAuthSession();
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
}
