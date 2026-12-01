import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import type { AppLayoutContext } from '../components/workspace/AppLayout';
import Spinner from '../components/shared/Spinner';
import { homeThemes, loadHomeTheme, saveHomeTheme } from '../helpers/settings/background';
import { useStoreProfile } from '../helpers/settings/storeProfile';

const supportEmail = 'support@trystocksavvy.com';

export default function Settings() {
  const { user, signOut, setWorkspaceTheme } = useOutletContext<AppLayoutContext>();
  const business = useStoreProfile().name.trim();
  const [savedTheme, setSavedTheme] = useState(loadHomeTheme);
  const [theme, setTheme] = useState(savedTheme);
  const [signingOut, setSigningOut] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    document.title = `Settings · ${business || 'Stocksavvy'}`;
  }, [business]);

  const dirty = theme !== savedTheme;

  function handleSave() {
    if (!dirty) return;
    if (saveHomeTheme(theme)) {
      setSavedTheme(theme);
      setWorkspaceTheme(theme);
      setStatus('Changes saved.');
    } else {
      setStatus('Could not save. Your browser may be blocking site storage.');
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      setStatus('Could not sign out. Please try again.');
      setSigningOut(false);
    }
  }

  return (
    <>
      <header className="plan-toolbar">
        <div className="plan-heading">
          <h1>Settings</h1>
        </div>
      </header>
    <div className="settings">
      <section className="app-card settings-list" aria-label="Settings">
        <div className="setting">
          <div>
            <h2 id="pos-title">Point of sale</h2>
            <p>
              Connect Clover or Toast so Stocksavvy can read your sales history,
              or switch to a different system.
            </p>
          </div>
          <Link className="app-secondary" to="/connectPOS">
            Connect or change POS
          </Link>
        </div>

        <div className="setting setting-stack">
          <div>
            <h2 id="home-theme-title">Workspace theme</h2>
            <p>Dark is the default. Light switches the workspace to white.</p>
          </div>
          <div className="background-options" role="radiogroup" aria-labelledby="home-theme-title">
            {homeThemes.map(option => (
              <label key={option} className="background-option">
                <input
                  type="radio"
                  name="home-theme"
                  value={option}
                  checked={theme === option}
                  onChange={() => {
                    setTheme(option);
                    setStatus('');
                  }}
                />
                <span className="background-swatch home-theme-swatch" data-theme={option} aria-hidden="true">
                  <span className="tp-nav"><b /><i data-on="true" /><i /><i /><u /></span>
                  <span className="tp-band"><span><s /><s /></span><em /></span>
                  <span className="tp-cols"><span className="tp-card"><s /><s /><s /></span><span className="tp-card"><em /><s /><s /></span></span>
                </span>
                <span>{option === 'dark' ? 'Dark (default)' : 'Light'}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="setting">
          <div>
            <h2 id="data-title">How we handle data</h2>
            <p>What we keep, what we never store, and how to delete your data.</p>
          </div>
          <Link className="app-secondary" to="/privacy">
            Read how we handle data
          </Link>
        </div>

        <div className="setting">
          <div>
            <h2 id="support-title">Support</h2>
            <p>
              Questions, or something not working? Email{' '}
              <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.
            </p>
          </div>
          <a className="app-secondary" href={`mailto:${supportEmail}`}>
            Email support
          </a>
        </div>

        <div className="settings-save">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            disabled={!dirty}
            onClick={handleSave}
          >
            Save changes
          </button>
          <span role="status" className="app-status">
            {status || (dirty ? 'You have unsaved changes.' : '')}
          </span>
          <span className="settings-account">
            <span className="storage-note">
              {user?.email ? <>Signed in as <strong>{user.email}</strong></> : 'Signed in with email'}
            </span>
            <button type="button" className="btn btn--soft btn--sm" onClick={handleSignOut} disabled={signingOut}>
              {signingOut ? <Spinner label="Signing out" /> : 'Sign out'}
            </button>
          </span>
        </div>
      </section>
    </div>
    </>
  );
}
