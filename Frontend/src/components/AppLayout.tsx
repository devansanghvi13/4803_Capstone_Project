import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import { useRestoreAuthSession } from '../helpers/auth';
import { glowPointer } from '../helpers/glowPointer';
import SiteFooter from './SiteFooter';
import Spinner from './Spinner';
import Wordmark from './Wordmark';
import '../css/app.css';

// Shell for signed-in screens (Calendar, Settings). It restores the session once and shares
// it with its pages through the outlet, the same way AuthLayout does for login and POS.
// These screens always use the landing page's dark theme.
export default function AppLayout() {
  const session = useRestoreAuthSession();

  if (!session.sessionReady) {
    return (
      <div className="theme-dark app-shell">
        <div className="session-loading app-loading">
          <Spinner label="Checking your session" />
        </div>
      </div>
    );
  }
  if (!session.emailConfirmed) return <Navigate to="/login" replace />;

  return (
    <div className="theme-dark app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header wrap">
        <Link className="header-brand" to="/" aria-label="Stocksavvy home">
          <img
            className="header-logo"
            src="/images/stocksavvy-glass.png"
            alt=""
            width="34"
            height="34"
          />
          <Wordmark />
        </Link>
        <nav className="app-nav" aria-label="Your store">
          <NavLink className="glow-pastel" {...glowPointer} to="/calendar">
            Calendar
          </NavLink>
          <NavLink className="glow-pastel" {...glowPointer} to="/settings">
            Settings
          </NavLink>
        </nav>
      </header>
      <main className="app-page wrap" id="main">
        <Outlet context={session} />
      </main>
      <SiteFooter />
    </div>
  );
}
