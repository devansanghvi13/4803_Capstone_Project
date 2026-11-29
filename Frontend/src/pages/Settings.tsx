import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useAuthSession } from '../helpers/auth';
import { glowPointer } from '../helpers/glowPointer';
import {
  dayNames,
  loadProfile,
  saveProfile,
  storeKinds,
  type DayHours,
  type StoreKind,
  type StoreProfile,
} from '../helpers/storeProfile';

const supportEmail = 'support@trystocksavvy.com';
// Most owners think of the week starting on Monday.
const weekOrder = [1, 2, 3, 4, 5, 6, 0];

export default function Settings() {
  const { user, signOut } = useAuthSession();
  const [saved, setSaved] = useState<StoreProfile>(loadProfile);
  const [draft, setDraft] = useState<StoreProfile>(saved);
  const [menuInput, setMenuInput] = useState('');
  const [menuError, setMenuError] = useState('');
  const [status, setStatus] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    document.title = 'Settings · Stocksavvy';
  }, []);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const hoursErrors = draft.hours.map((day) =>
    day.open && day.to <= day.from
      ? 'Closing time must be after opening time.'
      : '',
  );
  const hasErrors = hoursErrors.some(Boolean);

  function update<K extends keyof StoreProfile>(
    field: K,
    value: StoreProfile[K],
  ) {
    setDraft((current) => ({ ...current, [field]: value }));
    setStatus('');
  }

  function updateDay(index: number, change: Partial<DayHours>) {
    update(
      'hours',
      draft.hours.map((day, i) => (i === index ? { ...day, ...change } : day)),
    );
  }

  function addMenuItem() {
    const item = menuInput.trim().replace(/\s+/g, ' ');
    if (!item) return;
    if (
      draft.menu.some(
        (existing) => existing.toLowerCase() === item.toLowerCase(),
      )
    ) {
      setMenuError(`${item} is already on your list.`);
      return;
    }
    update('menu', [...draft.menu, item]);
    setMenuInput('');
    setMenuError('');
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (hasErrors || !dirty) return;
    const profile = {
      ...draft,
      name: draft.name.trim(),
      address: draft.address.trim(),
    };
    if (saveProfile(profile)) {
      setSaved(profile);
      setDraft(profile);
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
    <div className="settings">
      <div className="app-intro">
        <h1>Settings</h1>
        <p>
          Tell us about your store so your daily plan matches when you open and
          what you make.
        </p>
      </div>

      <form className="settings-form" onSubmit={handleSubmit} noValidate>
        <section className="app-card" aria-labelledby="store-title">
          <div className="card-heading">
            <h2 id="store-title">Store details</h2>
          </div>
          <div className="field-grid">
            <label>
              Store name
              <input
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
                autoComplete="organization"
                maxLength={80}
              />
            </label>
            <label>
              Type of business
              <select
                value={draft.kind}
                onChange={(e) => update('kind', e.target.value as StoreKind)}
              >
                <option value="">Choose one</option>
                {storeKinds.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-wide">
              Address
              <input
                value={draft.address}
                onChange={(e) => update('address', e.target.value)}
                autoComplete="street-address"
                maxLength={160}
                aria-describedby="address-hint"
              />
              <small id="address-hint">
                Used to find weather and nearby events for your area.
              </small>
            </label>
          </div>
        </section>

        <section className="app-card" aria-labelledby="hours-title">
          <div className="card-heading">
            <h2 id="hours-title">Store hours</h2>
            <p>Closed days show on your calendar.</p>
          </div>
          <ul className="hours-list">
            {weekOrder.map((index) => {
              const day = draft.hours[index];
              const name = dayNames[index];
              const errorId = `hours-error-${index}`;
              return (
                <li key={name} className={day.open ? undefined : 'closed'}>
                  <label className="hours-toggle">
                    <input
                      type="checkbox"
                      checked={day.open}
                      onChange={(e) =>
                        updateDay(index, { open: e.target.checked })
                      }
                    />
                    <span>{name}</span>
                  </label>
                  {day.open ? (
                    <div className="hours-times">
                      <input
                        type="time"
                        aria-label={`${name} opening time`}
                        value={day.from}
                        onChange={(e) =>
                          updateDay(index, { from: e.target.value })
                        }
                        aria-invalid={hoursErrors[index] ? true : undefined}
                        aria-describedby={
                          hoursErrors[index] ? errorId : undefined
                        }
                      />
                      <span aria-hidden="true">to</span>
                      <input
                        type="time"
                        aria-label={`${name} closing time`}
                        value={day.to}
                        onChange={(e) =>
                          updateDay(index, { to: e.target.value })
                        }
                        aria-invalid={hoursErrors[index] ? true : undefined}
                        aria-describedby={
                          hoursErrors[index] ? errorId : undefined
                        }
                      />
                    </div>
                  ) : (
                    <span className="hours-closed">Closed</span>
                  )}
                  {hoursErrors[index] && (
                    <span className="field-error" id={errorId}>
                      {hoursErrors[index]}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="app-card" aria-labelledby="menu-title">
          <div className="card-heading">
            <h2 id="menu-title">Menu items</h2>
            <p>
              The items you prep each day. Your plan will list quantities for
              these.
            </p>
          </div>
          <div className="menu-add">
            <label className="sr-only" htmlFor="menu-item">
              Menu item
            </label>
            <input
              id="menu-item"
              value={menuInput}
              placeholder="e.g. Glazed doughnut"
              maxLength={60}
              onChange={(e) => {
                setMenuInput(e.target.value);
                setMenuError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMenuItem();
                }
              }}
              aria-invalid={menuError ? true : undefined}
              aria-describedby={menuError ? 'menu-error' : undefined}
            />
            <button
              type="button"
              className="app-secondary"
              onClick={addMenuItem}
            >
              Add
            </button>
          </div>
          {menuError && (
            <span className="field-error" id="menu-error">
              {menuError}
            </span>
          )}
          {draft.menu.length > 0 ? (
            <ul className="menu-chips">
              {draft.menu.map((item) => (
                <li key={item}>
                  {item}
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() =>
                      update(
                        'menu',
                        draft.menu.filter((existing) => existing !== item),
                      )
                    }
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">No items yet.</p>
          )}
        </section>

        <div className="settings-save">
          <button
            type="submit"
            className="button button-small button-glow"
            {...glowPointer}
            disabled={!dirty || hasErrors}
          >
            Save changes
          </button>
          <span role="status" className="app-status">
            {status || (dirty ? 'You have unsaved changes.' : '')}
          </span>
          <small className="storage-note">Saved in this browser for now.</small>
        </div>
      </form>

      <div className="settings-side">
        <section className="app-card" aria-labelledby="pos-title">
          <div className="card-heading">
            <h2 id="pos-title">Point of sale</h2>
            <p>
              Connect Clover or Toast so Stocksavvy can read your sales history.
            </p>
          </div>
          <Link className="app-secondary" to="/connectPOS">
            Connect your POS
          </Link>
        </section>

        <section className="app-card" aria-labelledby="account-title">
          <div className="card-heading">
            <h2 id="account-title">Account</h2>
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
        </section>

        <section className="app-card" aria-labelledby="data-title">
          <div className="card-heading">
            <h2 id="data-title">Your data</h2>
            <p>
              To see, export, or delete your data, email{' '}
              <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.{' '}
              <Link to="/privacy">How we handle data</Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
