import { createContext, useContext, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { createHomeDataLoader } from '../home/homeData';
import { useRestoreAuthSession } from './auth';

// The session is checked once when the app opens and shared by every page, so moving between
// pages never waits on it again.
type Session = ReturnType<typeof useRestoreAuthSession> & {
  homeData: ReturnType<typeof createHomeDataLoader>;
};
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useRestoreAuthSession();
  const sessionKey = session.emailAccount ?? session.user?.id;
  const homeData = useMemo(() => createHomeDataLoader(), [sessionKey]);
  useEffect(() => homeData.cancel, [homeData]);

  return (
    <SessionContext.Provider value={{ ...session, homeData }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
}
