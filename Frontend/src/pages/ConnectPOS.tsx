import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuthSession } from '../helpers/auth';
import cloverLogo from '../images/clover.svg';
import toastLogo from '../images/toast.svg';
import Arrow from '../components/Arrow';

const providers = [
  { name: 'Clover', logo: cloverLogo },
  { name: 'Toast', logo: toastLogo },
];

export default function ConnectPOS() {
  const { sessionReady, emailConfirmed, signOut } = useAuthSession();
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (emailConfirmed) heading.current?.focus();
  }, [emailConfirmed]);

  if (!sessionReady) return <p role="status">Checking your session…</p>;
  if (!emailConfirmed) return <Navigate to="/login" replace />;

  return (
    <>
      <h1 className="pos-title" ref={heading} tabIndex={-1}>Connect your point of sale.</h1>
      <p>Choose where you record sales to build a prep forecast for your shop.</p>
      <div className="pos-list">
        {providers.map(({ name, logo }) => (
          <button className="auth-choice pos-choice glow-pastel" key={name} onClick={() => setNotice(name + ' connection is coming soon.')}>
            <span className="pos-provider">
              <span className="pos-logo"><img src={logo} alt="" width="28" height="28" /></span>
              {name}
            </span>
            <Arrow />
          </button>
        ))}
        <button className="auth-choice pos-coming-soon" disabled>More coming soon</button>
      </div>
      <p className="pos-privacy">
        We use your sales to build your forecast. We don’t store your raw POS data.{' '}
        <Link to="/privacy">How we handle data</Link>
      </p>
      <button className="auth-link" onClick={async () => {
        try { await signOut(); } catch { setNotice('Could not sign out. Please try again.'); }
      }}>Sign out</button>
      <div role="status" className="auth-status">{notice}</div>
    </>
  );
}
