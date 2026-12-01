import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import ChatAssistant from './ChatAssistant';
import WorkspaceNav from './WorkspaceNav';
import { loadHomeTheme, type HomeTheme } from '../../helpers/settings/background';
import { useSession } from '../../helpers/login/SessionContext';
import { useTabLoading } from '../../helpers/shared/tabLoading';
import '../../css/home.css';
import '../../css/item.css';
import '../../css/app.css';

// Shared workspace shell for Predictions, Calendar, and Settings.
export type AppLayoutContext = ReturnType<typeof useSession> & {
  setWorkspaceTheme: (theme: HomeTheme) => void;
};

export default function AppLayout() {
  const session = useSession();
  const onSettings = useLocation().pathname.startsWith('/settings'); // the assistant would sit on Sign out
  const [workspaceTheme, setWorkspaceTheme] = useState(loadHomeTheme);
  useTabLoading(!session.sessionReady); // the load shows on the tab; the page waits quietly

  if (session.sessionReady && !session.emailConfirmed && !session.user) return <Navigate to="/login" replace />;

  return (
    <div className={workspaceTheme === 'dark' ? 'plan-page workspace-dark' : 'plan-page'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <WorkspaceNav />
      <main className="plan-main item-main app-page" id="main">
        {session.sessionReady && <Outlet context={{ ...session, setWorkspaceTheme } satisfies AppLayoutContext} />}
      </main>
      {!onSettings && <ChatAssistant />}
    </div>
  );
}
