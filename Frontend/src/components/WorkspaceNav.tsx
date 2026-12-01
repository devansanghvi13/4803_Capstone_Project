import { Link, useLocation } from 'react-router-dom';
import { useStoreProfile } from '../helpers/settings/storeProfile';

const navLinks = [
  { to: '/home', label: 'Daily plan' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/calendar', label: 'Calendar' },
];

const settingsIcon = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z';

// The bar across the top of every signed-in page: the store, three places to go, and Settings.
// Sign out and the account email live in Settings, so nothing else competes with the page.
export default function WorkspaceNav() {
  const { pathname } = useLocation();
  const name = useStoreProfile().name.trim();
  const here = (to: string) => (pathname === to || pathname.startsWith(to + '/') ? 'page' : undefined);

  return (
    <header className="workspace-nav">
      <Link className="workspace-brand" to="/home" aria-label={(name || 'Your store') + ' daily plan'}>
        <span className="plan-mark" aria-hidden="true">{(name || 'S').charAt(0).toUpperCase()}</span>
        <span className="plan-name">{name || 'Your store'}</span>
      </Link>
      <nav aria-label="Workspace">
        {navLinks.map(link => <Link key={link.to} to={link.to} aria-current={here(link.to)}>{link.label}</Link>)}
      </nav>
      <Link className="workspace-settings" to="/settings" aria-label="Settings" title="Settings" aria-current={here('/settings')}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={settingsIcon} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Link>
    </header>
  );
}
