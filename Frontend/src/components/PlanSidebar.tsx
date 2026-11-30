import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { readLocal, writeLocal } from '../helpers/localStore';
import Spinner from './Spinner';
import Wordmark from './Wordmark';
import { useStoreProfile } from '../helpers/storeProfile';
import { useSession } from '../helpers/SessionContext';

const sidebarKey = 'stocksavvy:sidebar-collapsed';

const navLinks = [
  { to: '/home', label: 'Daily plan', icon: 'M9 4h6v3H9zM7 5.5H5.5v14h13v-14H17M9 12h6M9 16h4' },
  { to: '/predictions', label: 'Predictions', icon: 'M4 19V5M4 19h16M7 15l4-5 3 3 5-7' },
  { to: '/calendar', label: 'Events calendar', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
];

const settingsIcon = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z';

// The workspace sidebar, shared by the Daily plan and the item pages. Item pages belong to the Daily plan.
export default function PlanSidebar() {
  const [savedCollapsed, setCollapsed] = useState(() => readLocal(sidebarKey, value => value === true));
  const drag = useRef<AbortController | null>(null);
  const [dragCollapsed, setDragCollapsed] = useState<boolean | null>(null);
  const collapsed = dragCollapsed ?? savedCollapsed;
  const sidebarRef = useRef<HTMLElement>(null);
  const previousHeight = useRef<number | null>(null);
  const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const { user, sessionReady, signOut } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const store = useStoreProfile();
  const name = store.name.trim();

  function saveCollapsed(next: boolean) {
    if (next !== savedCollapsed && window.matchMedia('(max-width: 850px) and (prefers-reduced-motion: no-preference)').matches) {
      previousHeight.current = sidebarRef.current?.getBoundingClientRect().height ?? null;
    }
    setCollapsed(next);
    writeLocal(sidebarKey, next);
  }

  useEffect(() => () => drag.current?.abort(), []);

  useLayoutEffect(() => {
    const sidebar = sidebarRef.current;
    const from = previousHeight.current;
    previousHeight.current = null;
    if (!sidebar || from === null) return;
    const to = sidebar.getBoundingClientRect().height;
    const animation = sidebar.animate(
      [{ height: from + 'px', overflow: 'clip' }, { height: to + 'px', overflow: 'clip' }],
      { duration: 560, easing: 'ease-in-out' },
    );
    return () => animation.cancel();
  }, [savedCollapsed]);

  function endDrag() {
    drag.current?.abort();
    drag.current = null;
    setDragCollapsed(null);
  }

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
    <aside ref={sidebarRef} className="plan-sidebar" data-collapsed={collapsed} data-dragging={dragCollapsed !== null}>
      <div className="sidebar-divider" role="separator" tabIndex={0} aria-label="Workspace sidebar width"
        aria-orientation="vertical" aria-controls="workspace-navigation" aria-valuemin={0} aria-valuemax={1}
        aria-valuenow={collapsed ? 0 : 1} aria-valuetext={collapsed ? 'Collapsed' : 'Expanded'}
        title="Drag left to collapse or right to expand"
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          const sidebar = event.currentTarget.parentElement!;
          const width = sidebar.getBoundingClientRect().width;
          const expandedWidth = collapsed ? Math.min(252, Math.max(195, window.innerWidth * 0.18)) : width;
          const { clientX, pointerId } = event;
          const controller = new AbortController();
          drag.current?.abort();
          drag.current = controller;
          const options = { signal: controller.signal };
          const snapPoint = clientX + (118 + expandedWidth) / 2 - width;
          setDragCollapsed(collapsed);
          window.addEventListener('pointermove', move => {
            if (move.pointerId === pointerId) setDragCollapsed(move.clientX < snapPoint);
          }, options);
          window.addEventListener('pointerup', up => {
            if (up.pointerId !== pointerId) return;
            saveCollapsed(up.clientX < snapPoint);
            endDrag();
          }, options);
          window.addEventListener('pointercancel', endDrag, options);
          window.addEventListener('blur', endDrag, options);
        }}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          saveCollapsed(event.key === 'ArrowLeft');
        }}
      />
      <Link className="plan-brand" to="/home" aria-label={(name || 'Your store') + ' daily plan'}>
        <span className="plan-mark" aria-hidden="true">{(name || 'S').charAt(0).toUpperCase()}</span>
        <span className="plan-name">{name || 'Your store'}</span>
      </Link>
      <nav aria-label="Workspace" id="workspace-navigation">
        {navLinks.map(link => <Link key={link.to} to={link.to} aria-label={link.label} title={collapsed ? link.label : undefined} aria-current={pathname === link.to || pathname.startsWith(link.to + '/') ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={link.icon} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="sidebar-label">{link.label}</span>
        </Link>)}
      </nav>
      <div className="plan-account">
        {user?.email && <p>Signed in as <strong>{user.email}</strong></p>}
        <div className="plan-account-actions">
          <Link className="plan-secondary plan-settings-link" to="/settings" aria-label="Settings" title="Settings" aria-current={pathname === '/settings' || pathname.startsWith('/settings/') ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={settingsIcon} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
          <button className="plan-secondary plan-logout" aria-label="Sign out" title={collapsed ? 'Sign out' : undefined} disabled={!sessionReady || signingOut} onClick={handleSignOut}>
            {signingOut ? <Spinner label="Signing out" /> : <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            <span className="sidebar-label">Sign out</span>
          </button>
        </div>
        <p role="status" className="plan-account-error">{signOutError}</p>
        <p className="plan-powered"><img src="/images/stocksavvy-glass.png" alt="" />Powered by <Wordmark /></p>
      </div>
    </aside>
  );
}
