import Spinner from '../components/shared/Spinner';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuthSession } from '../helpers/login/auth';
import cloverLogo from '../images/clover.svg';
import toastLogo from '../images/toast.svg';
import Arrow from '../components/shared/Arrow';

const isProd = String(import.meta.env.VITE_PROD).trim().toLowerCase() === 'true'; // 'true', 'True' and 'TRUE' all count

const providers = [
  { name: 'Clover', logo: cloverLogo },
  { name: 'Toast', logo: toastLogo },
];

export default function ConnectPOS() {
  const { sessionReady, emailConfirmed, signOut } = useAuthSession();
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<'clover' | 'logout' | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const backend = import.meta.env.VITE_API_URL;

  useEffect(() => {
    if (emailConfirmed) heading.current?.focus();
  }, [emailConfirmed]);

  useEffect(() => {
    // The Back button can restore the page exactly as it was during the Clover redirect.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(null);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  async function handleCloverClick() {
    if (pending) return;
    setNotice('');
    setPending('clover');
    if (!isProd) {
      // Development and demos: skip Clover. The backend fills in a sample store for this account, then on to the plan.
      try {
        const response = await fetch(`${backend}/dummy/create/store`, { credentials: 'include' });
        if (!response.ok) throw new Error('Sample store failed');
        window.location.assign('/home');
      } catch {
        setPending(null);
        setNotice('Could not set up the sample store. Please try again.');
      }
      return;
    }
    try {
      const response = await fetch(`${backend}/clover/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Stocksavvy-Request': '1',
        },
        credentials: 'include',
      });
      if (response.status === 401) return window.location.assign('/login?reason=session_expired'); // the login ran out
      if (!response.ok) throw new Error('Clover start failed');
      const data = await response.json();
      if (!data?.authorization_url) throw new Error('Missing authorization URL');
      window.location.assign(data.authorization_url);
    } catch {
      setPending(null);
      setNotice('Could not start the Clover connection. Please try again.');
    }
  }

  function handleToastClick() {
    setNotice('Toast POS connection is coming soon.');
  }

  if (!sessionReady) {
    return <div className="session-loading"><Spinner label="Getting your account ready" /></div>;
  }
  if (!emailConfirmed) return <Navigate to="/login" replace />;

  return (
    <>
      <span className="pos-step">Step 1 of 3</span>
      <h1 className="pos-title" ref={heading} tabIndex={-1}>Connect your point of sale.</h1>
      <p>Choose where you record sales to build a prep forecast for your shop.</p>
      <div className="pos-list">
        {providers.map(({ name, logo }) => (
          <button className="auth-choice pos-choice" key={name} disabled={pending !== null} data-active={pending === 'clover' && name === 'Clover'} onClick={name === 'Clover' ? handleCloverClick : handleToastClick}>
            <span className="pos-provider">
              <span className="pos-logo"><img src={logo} alt="" width="28" height="28" /></span>
              {name}
            </span>
            {pending === 'clover' && name === 'Clover' ? <span className="pos-state">Connecting…</span> : <Arrow />}
          </button>
        ))}
        <button className="auth-choice pos-coming-soon" disabled>More coming soon</button>
      </div>
      <div className="pos-progress" data-phase={pending === 'clover' ? 'connecting' : 'idle'} aria-hidden="true"><i /></div>
      <p className="pos-note" role="status">{pending === 'clover' ? 'Asking Clover for access…' : ''}</p>
      <p className="pos-privacy">
        We use your sales to build your forecast. We don’t store your raw POS data.{' '}
        <Link to="/privacy">How we handle data</Link>
      </p>
      <button className="auth-link" disabled={pending !== null} onClick={async () => {
        setPending('logout');
        try { await signOut(); } catch { setNotice('Could not sign out. Please try again.'); } finally { setPending(null); }
      }}>{pending === 'logout' ? <Spinner label="Signing out" /> : 'Sign out'}</button>
      <div role="status" className="auth-status">{notice}</div>
    </>
  );
}
