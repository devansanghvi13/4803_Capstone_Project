import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import type { AppLayoutContext } from '../components/AppLayout';
import Spinner from '../components/Spinner';
import { glowPointer } from '../helpers/glowPointer';
import {
  applyBackground,
  backgrounds,
  homeThemes,
  loadBackground,
  loadHomeTheme,
  saveBackground,
  saveHomeTheme,
  type BackgroundId,
  type HomeTheme,
} from '../helpers/background';
import { useStoreProfile } from '../helpers/storeProfile';

const supportEmail = 'support@trystocksavvy.com';

export default function Settings() {
  const { user, signOut, setWorkspaceTheme } = useOutletContext<AppLayoutContext>();
  const business = useStoreProfile().name.trim();
  const [saved, setSaved] = useState<BackgroundId>(loadBackground);
  const [background, setBackground] = useState<BackgroundId>(saved);
  const [savedTheme, setSavedTheme] = useState(loadHomeTheme);
  const [theme, setTheme] = useState(savedTheme);
  const [signingOut, setSigningOut] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    document.title = `Settings · ${business || 'Stocksavvy'}`;
  }, [business]);

  // A choice previews right away but is only kept on Save; leaving the page unsaved puts the old one back.
  useEffect(() => () => applyBackground(loadBackground()), []);

  const dirty = background !== saved || theme !== savedTheme;

  function chooseBackground(id: BackgroundId) {
    setBackground(id);
    applyBackground(id);
    setStatus('');
  }

  function handleSave() {
    if (!dirty) return;
    const backgroundSaved = background === saved || saveBackground(background);
    const themeSaved = theme === savedTheme || saveHomeTheme(theme);
    if (backgroundSaved) setSaved(background);
    if (themeSaved) {
      setSavedTheme(theme);
      setWorkspaceTheme(theme);
    }
    setStatus(backgroundSaved && themeSaved
      ? 'Changes saved.'
      : 'Some changes could not be saved. Your browser may be blocking site storage.');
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
    <div className="settings">
      <section className="app-card settings-list" aria-label="Settings">
        <div className="app-intro">
          <h1>Settings</h1>
        </div>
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

        <div className="setting">
          <div>
            <h2 id="account-title">Sign out</h2>
            <p>
              {user?.email ? (
                <>
                  Signed in with Google as <strong>{user.email}</strong>.
                </>
              ) : (
                'Signed in with email.'
              )}
            </p>
          </div>
          <button
            type="button"
            className="app-secondary"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? <Spinner label="Signing out" /> : 'Sign out'}
          </button>
        </div>

        <div className="setting setting-stack">
          <div>
            <h2 id="home-theme-title">Workspace theme</h2>
            <p>Dark uses a charcoal backdrop. Light uses your background choice below.</p>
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
                <span className="background-swatch home-theme-swatch" data-theme={option} aria-hidden="true" />
                <span>{option === 'dark' ? 'Dark (default)' : 'Light'}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="setting setting-stack">
          <div>
            <h2 id="background-title">Background theme</h2>
            <p>Choose the backdrop used in Light theme.</p>
          </div>
          <div
            className="background-options"
            role="radiogroup"
            aria-labelledby="background-title"
          >
            {backgrounds.map((option) => (
              <label key={option.id} className="background-option">
                <input
                  type="radio"
                  name="background"
                  value={option.id}
                  checked={background === option.id}
                  onChange={() => chooseBackground(option.id)}
                />
                <span
                  className="background-swatch"
                  style={
                    option.image
                      ? { backgroundImage: `url(${option.image})` }
                      : undefined
                  }
                />
                <span>{option.label}</span>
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
            className="button button-small button-glow"
            {...glowPointer}
            disabled={!dirty}
            onClick={handleSave}
          >
            Save changes
          </button>
          <span role="status" className="app-status">
            {status || (dirty ? 'You have unsaved changes.' : '')}
          </span>
        </div>
      </section>
    </div>
  );
}
