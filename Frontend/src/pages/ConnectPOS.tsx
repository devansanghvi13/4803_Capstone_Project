import { glowPointer } from '../helpers/glowPointer';
import Spinner from '../components/Spinner';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuthSession } from '../helpers/auth';
import cloverLogo from '../images/clover.svg';
import toastLogo from '../images/toast.svg';
import Arrow from '../components/Arrow';

const prod = import.meta.env.VITE_PROD // TODO: Remove when actually in production

const providers = [
  { name: 'Clover', logo: cloverLogo },
  { name: 'Toast', logo: toastLogo },
];

export default function ConnectPOS() {
  console.log(prod)
  const { sessionReady, emailConfirmed, signOut } = useAuthSession();
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<'clover' | 'logout' | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const location = useLocation();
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
    setPending('clover');
    // Start your Clover connection here.
    console.log("Hello this is the clover click, coming soon...");
    try {
      const response = await fetch(`${backend}/clover/start`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Stocksavvy-Request": '1',
        },
        credentials: 'include',
      });
      
      const data = await response.json();
      const authorization_url = data.authorization_url;
      window.location.assign(authorization_url);
      console.log("Hello")
    } catch {
      setPending(null);
      console.log("Login failed")
      setNotice('Could not start the Clover connection. Please try again.');
    }
  }

  function handleToastClick() {
    // Start your Toast connection here.
    console.log("Hello this is the toast click, coming soon...");
  }

  function handleTESTClover(){ // Remove in production
    window.location.assign("/home");
  }

  if (!sessionReady) return <div className="session-loading"><Spinner label="Checking your session" /></div>;
  if (!emailConfirmed) return <Navigate to="/login" replace />;


  if (prod === 'True'){ // remove this if statement in production
      return (
      <>
        <h1 className="pos-title" ref={heading} tabIndex={-1}>Connect your point of sale.</h1>
        <p>Choose where you record sales to build a prep forecast for your shop.</p>
        <div className="pos-list">
          {providers.map(({ name, logo }) => (
            <button className="auth-choice pos-choice glow-pastel" {...glowPointer} key={name} disabled={pending !== null} onClick={name === 'Clover' ? handleCloverClick : () => handleToastClick()}>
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
  else{ // remove this else block in production
      return (
      <>
        <h1 className="pos-title" ref={heading} tabIndex={-1}>Connect your point of sale.</h1>
        <p>Choose where you record sales to build a prep forecast for your shop.</p>
        <div className="pos-list">
          {providers.map(({ name, logo }) => (
            <button className="auth-choice pos-choice glow-pastel" {...glowPointer} key={name} disabled={pending !== null} onClick={name === 'Clover' ? handleTESTClover : () => handleToastClick()}>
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
}
