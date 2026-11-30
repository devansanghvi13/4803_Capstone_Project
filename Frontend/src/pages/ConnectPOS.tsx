import { glowPointer } from '../helpers/glowPointer';
import Spinner from '../components/Spinner';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuthSession } from '../helpers/auth';
import cloverLogo from '../images/clover.svg';
import toastLogo from '../images/toast.svg';
import Arrow from '../components/Arrow';

const isProd = import.meta.env.VITE_PROD === 'True';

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
    if (!isProd) {
      window.location.assign('/home');
      return;
    }
    setPending('clover');
    try {
      const response = await fetch(`${backend}/clover/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Stocksavvy-Request': '1',
        },
        credentials: 'include',
      });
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

  if (!sessionReady) return <div className="session-loading" aria-hidden="true" />;
  if (!emailConfirmed) return <Navigate to="/login" replace />;

  return (
    <>
      <h1 className="pos-title" ref={heading} tabIndex={-1}>Connect your point of sale.</h1>
      <p>Choose where you record sales to build a prep forecast for your shop.</p>
      <div className="pos-list">
        {providers.map(({ name, logo }) => (
          <button className="auth-choice pos-choice glow-pastel" {...glowPointer} key={name} disabled={pending !== null} onClick={name === 'Clover' ? handleCloverClick : handleToastClick}>
            <span className="pos-provider">
              <span className="pos-logo"><img src={logo} alt="" width="28" height="28" /></span>
              {name}
            </span>
            {pending === 'clover' && name === 'Clover' ? <Spinner label="Connecting to Clover" /> : <Arrow />}
          </button>
        ))}
        <button className="auth-choice pos-coming-soon" disabled>More coming soon</button>
      </div>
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
