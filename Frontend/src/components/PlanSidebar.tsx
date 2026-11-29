import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Spinner from './Spinner';
import Wordmark from './Wordmark';
import { useRestoreAuthSession } from '../helpers/auth';
import { glowPointer } from '../helpers/glowPointer';

const navLinks = [
  { to: '/home', label: 'Daily plan', icon: 'M9 4h6v3H9zM7 5.5H5.5v14h13v-14H17M9 12h6M9 16h4' },
  { to: '/calendar', label: 'Events calendar', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
  { to: '/settings', label: 'Settings', icon: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6' },
];

// The workspace sidebar, shared by the Daily plan and the item pages. Item pages belong to the Daily plan.
export default function PlanSidebar() {
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const { user, sessionReady, signOut } = useRestoreAuthSession();
  const navigate = useNavigate();

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError('');
    try {
      await signOut();
      navigate('/login');
    } catch {
      setSignOutError('Could not sign out. Please try again.');
      setSigningOut(false);
    }
  }

  return (
    <aside className="plan-sidebar">
      <Link className="plan-brand" to="/home" aria-label="Stocksavvy home">
        <img className="header-logo" src="/images/stocksavvy-glass.png" alt="" />
        <Wordmark />
      </Link>
      <p className="plan-store">Juniper Bakehouse</p>
      <nav aria-label="Workspace">
        {navLinks.map(link => <Link key={link.to} className="glow-pastel" {...glowPointer} to={link.to} aria-current={link.to === '/home' ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={link.icon} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {link.label}
        </Link>)}
      </nav>
      <div className="plan-account">
        {user?.email && <p>Signed in as <strong>{user.email}</strong></p>}
        <button className="plan-secondary plan-logout glow-pastel" {...glowPointer} disabled={!sessionReady || signingOut} onClick={handleSignOut}>
          {signingOut ? <Spinner label="Signing out" /> : <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          Sign out
        </button>
        <p role="status" className="plan-account-error">{signOutError}</p>
      </div>
    </aside>
  );
}
