import { Navigate, Outlet, useMatch } from 'react-router-dom';
import ChatAssistant from './ChatAssistant';
import PlanSidebar from './PlanSidebar';
import { loadHomeTheme } from '../helpers/background';
import { useSession } from '../helpers/SessionContext';
import { useTabLoading } from '../helpers/tabLoading';
import '../css/home.css';
import '../css/item.css';
import '../css/app.css';

// Shared workspace shell for Predictions, Calendar, and Settings.
export default function AppLayout() {
  const session = useSession();
  const predictions = useMatch('/predictions');
  const calendar = useMatch('/calendar');
  const darkWorkspace = (predictions || calendar) && loadHomeTheme() === 'dark';
  useTabLoading(!session.sessionReady); // the load shows on the tab; the page waits quietly

  if (session.sessionReady && !session.emailConfirmed && !session.user) return <Navigate to="/login" replace />;

  return (
    <div className={darkWorkspace ? 'plan-page workspace-dark' : 'plan-page'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <PlanSidebar />
      <main className="plan-main item-main app-page" id="main">
        {session.sessionReady && <Outlet context={session} />}
      </main>
      <ChatAssistant />
    </div>
  );
}
