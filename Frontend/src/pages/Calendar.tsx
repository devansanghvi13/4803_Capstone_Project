import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { glowPointer } from '../helpers/glowPointer';
import {
  dateKey,
  fromKey,
  holidaysFor,
  type Holiday,
} from '../helpers/holidays';
import { readLocal, writeLocal } from '../helpers/localStore';
import { dayNames, loadProfile } from '../helpers/storeProfile';

// Days the owner marks because they change how much to prep. Forecasting is still in
// development, so the page describes these as context for the plan, not as predictions.
type Kind = 'event' | 'order' | 'hours' | 'closed';
type Effect = 'busier' | 'slower' | 'unsure';
type CalendarEntry = {
  id: string;
  date: string;
  title: string;
  kind: Kind;
  effect: Effect;
  note: string;
};

const kinds: Record<Kind, string> = {
  event: 'Local event',
  order: 'Large or catering order',
  hours: 'Special hours',
  closed: 'Closed',
};
const effects: Record<Effect, string> = {
  busier: 'Busier than usual',
  slower: 'Slower than usual',
  unsure: 'Not sure',
};
const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const storageKey = 'stocksavvy:calendar';

function isEntry(value: unknown): value is CalendarEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
    typeof entry.title === 'string' &&
    typeof entry.kind === 'string' &&
    entry.kind in kinds &&
    typeof entry.effect === 'string' &&
    entry.effect in effects &&
    typeof entry.note === 'string'
  );
}

const loadEntries = () =>
  readLocal(storageKey, (value) =>
    Array.isArray(value) ? value.filter(isEntry) : [],
  );

const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
const shortDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const monthTitle = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
});

export default function Calendar() {
  const todayKey = dateKey(new Date());
  const [selected, setSelected] = useState(todayKey);
  const [view, setView] = useState(() => {
    const today = new Date();
    return { year: today.getFullYear(), month: today.getMonth() };
  });
  const [entries, setEntries] = useState<CalendarEntry[]>(loadEntries);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<Kind>('event');
  const [effect, setEffect] = useState<Effect>('busier');
  const [note, setNote] = useState('');
  const [titleError, setTitleError] = useState('');
  const [status, setStatus] = useState('');
  const [hours] = useState(() => loadProfile().hours);
  const grid = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    document.title = 'Calendar · Stocksavvy';
  }, []);

  // After arrow-key navigation, focus follows the selected day, even into another month.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${selected}"]`)
      ?.focus();
  }, [selected, view]);

  const holidays = useMemo(() => {
    const byDate = new Map<string, Holiday[]>();
    for (const year of [view.year - 1, view.year, view.year + 1]) {
      for (const holiday of holidaysFor(year)) {
        byDate.set(holiday.date, [
          ...(byDate.get(holiday.date) ?? []),
          holiday,
        ]);
      }
    }
    return byDate;
  }, [view.year]);

  const entriesByDate = useMemo(() => {
    const byDate = new Map<string, CalendarEntry[]>();
    for (const entry of entries)
      byDate.set(entry.date, [...(byDate.get(entry.date) ?? []), entry]);
    return byDate;
  }, [entries]);

  const weeks = useMemo(() => {
    const leading = new Date(view.year, view.month, 1).getDay();
    const days = new Date(view.year, view.month + 1, 0).getDate();
    const cells: (string | null)[] = Array.from(
      { length: leading },
      () => null,
    );
    for (let day = 1; day <= days; day++)
      cells.push(dateKey(new Date(view.year, view.month, day)));
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, i) =>
      cells.slice(i * 7, i * 7 + 7),
    );
  }, [view]);

  // The next four weeks of holidays and marked days, for a quick read without paging months.
  const upcoming = useMemo(() => {
    const start = fromKey(todayKey);
    const year = start.getFullYear();
    const nearby = [...holidaysFor(year), ...holidaysFor(year + 1)];
    const items: { date: string; label: string; holiday: boolean }[] = [];
    for (let offset = 0; offset < 28; offset++) {
      const key = dateKey(
        new Date(year, start.getMonth(), start.getDate() + offset),
      );
      for (const h of nearby)
        if (h.date === key)
          items.push({ date: key, label: h.name, holiday: true });
      for (const entry of entriesByDate.get(key) ?? [])
        items.push({ date: key, label: entry.title, holiday: false });
    }
    return items;
  }, [todayKey, entriesByDate]);

  function persist(next: CalendarEntry[], message: string) {
    if (writeLocal(storageKey, next)) {
      setEntries(next);
      setStatus(message);
    } else {
      setStatus('Could not save. Your browser may be blocking site storage.');
    }
  }

  function select(key: string, focus = false) {
    const date = fromKey(key);
    moveFocus.current = focus;
    setSelected(key);
    setView({ year: date.getFullYear(), month: date.getMonth() });
    setStatus('');
  }

  function shiftMonth(delta: number) {
    const first = new Date(view.year, view.month + delta, 1);
    setView({ year: first.getFullYear(), month: first.getMonth() });
  }

  function handleGridKey(event: KeyboardEvent<HTMLButtonElement>, key: string) {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const date = fromKey(key);
    select(
      dateKey(
        new Date(date.getFullYear(), date.getMonth(), date.getDate() + step),
      ),
      true,
    );
  }

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError(
        'Add a short description, like “Farmers market” or “Office breakfast order”.',
      );
      return;
    }
    const entry: CalendarEntry = {
      id: crypto.randomUUID(),
      date: selected,
      title: trimmed,
      kind,
      effect: kind === 'closed' ? 'unsure' : effect,
      note: note.trim(),
    };
    persist(
      [...entries, entry],
      `Added ${trimmed} to ${shortDate.format(fromKey(selected))}.`,
    );
    setTitle('');
    setNote('');
    setTitleError('');
  }

  const selectedDate = fromKey(selected);
  const selectedHolidays = holidays.get(selected) ?? [];
  const selectedEntries = entriesByDate.get(selected) ?? [];
  const usuallyClosed = !hours[selectedDate.getDay()].open;
  // The selected day is the one tab stop; if it is in another month, the first day takes it.
  const tabStop =
    selected.slice(0, 7) ===
    dateKey(new Date(view.year, view.month, 1)).slice(0, 7)
      ? selected
      : dateKey(new Date(view.year, view.month, 1));

  return (
    <div className="calendar">
      <div className="app-intro">
        <h1>Calendar</h1>
        <p>
          Mark the days that change how much you prep: local events, big orders,
          and closures. Forecasting is still in development; these days are the
          local context it is built to use.
        </p>
      </div>

      <section
        className="app-card calendar-month"
        aria-labelledby="month-title"
      >
        <div className="month-bar">
          <h2 id="month-title" aria-live="polite">
            {monthTitle.format(new Date(view.year, view.month, 1))}
          </h2>
          <div className="month-controls">
            <button
              type="button"
              className="app-secondary"
              onClick={() => select(todayKey)}
            >
              Today
            </button>
            <button
              type="button"
              className="app-icon"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              className="app-icon"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </div>
        <table className="month-grid" ref={grid} aria-labelledby="month-title">
          <thead>
            <tr>
              {weekdayShort.map((day, i) => (
                <th key={day} scope="col" abbr={dayNames[i]}>
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, w) => (
              <tr key={w}>
                {week.map((key, d) => {
                  if (!key) return <td key={d} className="outside" />;
                  const date = fromKey(key);
                  const dayHolidays = holidays.get(key) ?? [];
                  const dayEntries = entriesByDate.get(key) ?? [];
                  const closed =
                    !hours[date.getDay()].open ||
                    dayEntries.some((e) => e.kind === 'closed');
                  const labels = [
                    ...dayHolidays.map((h) => h.name),
                    ...dayEntries.map((e) => e.title),
                  ];
                  const description = [
                    longDate.format(date),
                    key === todayKey ? 'today' : '',
                    closed ? 'closed' : '',
                    ...labels,
                  ]
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <td key={key}>
                      <button
                        type="button"
                        data-date={key}
                        className={[
                          'day',
                          key === todayKey && 'today',
                          closed && 'closed',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-pressed={key === selected}
                        aria-label={description}
                        tabIndex={key === tabStop ? 0 : -1}
                        onClick={() => select(key)}
                        onKeyDown={(e) => handleGridKey(e, key)}
                      >
                        <span className="day-number">{date.getDate()}</span>
                        <span className="day-marks" aria-hidden="true">
                          {dayHolidays.map((h) => (
                            <span key={h.name} className="mark holiday">
                              {h.name}
                            </span>
                          ))}
                          {dayEntries.map((e) => (
                            <span key={e.id} className={`mark entry ${e.kind}`}>
                              {e.title}
                            </span>
                          ))}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="month-legend" aria-label="Legend">
          <li>
            <i className="holiday" />
            Holiday
          </li>
          <li>
            <i className="entry" />
            Your marked days
          </li>
          <li>
            <i className="closed" />
            Closed
          </li>
        </ul>
      </section>

      <div className="calendar-side">
        <section className="app-card day-detail" aria-labelledby="day-title">
          <div className="card-heading">
            <h2 id="day-title">{longDate.format(selectedDate)}</h2>
            {selected === todayKey && <p>Today</p>}
          </div>

          {usuallyClosed && (
            <p className="day-note">
              Your store is usually closed on {dayNames[selectedDate.getDay()]}
              s. <Link to="/settings">Change hours</Link>
            </p>
          )}

          {selectedHolidays.length + selectedEntries.length > 0 ? (
            <ul className="day-items">
              {selectedHolidays.map((h) => (
                <li key={h.name} className="holiday">
                  <div>
                    <strong>{h.name}</strong>
                    <span>Holiday</span>
                  </div>
                </li>
              ))}
              {selectedEntries.map((entry) => (
                <li key={entry.id} className={entry.kind}>
                  <div>
                    <strong>{entry.title}</strong>
                    <span>
                      {kinds[entry.kind]}
                      {entry.kind !== 'closed' && ` · ${effects[entry.effect]}`}
                    </span>
                    {entry.note && <p>{entry.note}</p>}
                  </div>
                  <button
                    type="button"
                    className="app-link"
                    onClick={() =>
                      persist(
                        entries.filter((e) => e.id !== entry.id),
                        `Removed ${entry.title}.`,
                      )
                    }
                  >
                    Remove<span className="sr-only"> {entry.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">Nothing marked for this day.</p>
          )}

          <form className="day-form" onSubmit={handleAdd} noValidate>
            <h3>Mark this day</h3>
            <label>
              What’s happening
              <input
                value={title}
                maxLength={80}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError('');
                }}
                aria-invalid={titleError ? true : undefined}
                aria-describedby={titleError ? 'title-error' : undefined}
              />
            </label>
            {titleError && (
              <span className="field-error" id="title-error">
                {titleError}
              </span>
            )}
            <label>
              Type
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as Kind)}
              >
                {(Object.keys(kinds) as Kind[]).map((k) => (
                  <option key={k} value={k}>
                    {kinds[k]}
                  </option>
                ))}
              </select>
            </label>
            {kind !== 'closed' && (
              <fieldset>
                <legend>How will it change the day?</legend>
                <div className="effect-options">
                  {(Object.keys(effects) as Effect[]).map((e) => (
                    <label key={e}>
                      <input
                        type="radio"
                        name="effect"
                        value={e}
                        checked={effect === e}
                        onChange={() => setEffect(e)}
                      />
                      <span>{effects[e]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <label>
              <span>
                Notes <span className="optional">(optional)</span>
              </span>
              <textarea
                value={note}
                rows={2}
                maxLength={240}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button
              type="submit"
              className="button button-small button-glow"
              {...glowPointer}
            >
              Add to {shortDate.format(selectedDate)}
            </button>
          </form>
          <div role="status" className="app-status">
            {status}
          </div>
        </section>

        <section className="app-card" aria-labelledby="upcoming-title">
          <div className="card-heading">
            <h2 id="upcoming-title">Next four weeks</h2>
          </div>
          {upcoming.length > 0 ? (
            <ul className="upcoming">
              {upcoming.map((item, i) => (
                <li key={`${item.date}-${i}`}>
                  <button type="button" onClick={() => select(item.date)}>
                    <time dateTime={item.date}>
                      {shortDate.format(fromKey(item.date))}
                    </time>
                    <span className={item.holiday ? 'holiday' : 'entry'}>
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">
              No holidays or marked days in the next four weeks.
            </p>
          )}
          <small className="storage-note">
            Holidays are U.S. dates. Your marked days are saved in this browser
            for now.
          </small>
        </section>
      </div>
    </div>
  );
}
