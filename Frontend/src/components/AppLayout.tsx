import { Navigate, Outlet } from 'react-router-dom';
import ChatAssistant from './ChatAssistant';
import PlanSidebar from './PlanSidebar';
import { useSession } from '../helpers/SessionContext';
import { useTabLoading } from '../helpers/tabLoading';
import '../css/home.css';
import '../css/item.css';
import '../css/app.css';

// Shell for the signed-in pages that are not the Daily plan (Calendar, Settings): the same sidebar,
// painted sky and dark panels as the Daily plan. It restores the session once and shares it with its
// pages through the outlet, the same way AuthLayout does for login and POS.
export default function AppLayout() {
  const session = useSession();
  useTabLoading(!session.sessionReady); // the load shows on the tab; the page waits quietly

  if (session.sessionReady && !session.emailConfirmed && !session.user) return <Navigate to="/login" replace />;

  return (
    <div className="plan-page">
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
