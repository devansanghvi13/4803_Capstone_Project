import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import Arrow from '../components/shared/Arrow';
import PageBand from '../components/workspace/PageBand';
import {
  dateKey,
  fromKey,
  holidaysFor,
  type Holiday,
} from '../helpers/calendar/holidays';
import { summarizeWeather } from '../helpers/home/weatherSummary';
import { useSession } from '../helpers/login/SessionContext';
import { dayNames, useStoreProfile } from '../helpers/settings/storeProfile';

const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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
  const { name, hours } = useStoreProfile();
  const { homeData } = useSession();
  const [forecastResult, setForecastResult] = useState<{
    loader: typeof homeData;
    data: Awaited<ReturnType<typeof homeData.load>> | null;
  }>();
  const forecastData = forecastResult?.loader === homeData
    ? forecastResult.data
    : homeData.getLoadedData();
  const business = name.trim();
  const grid = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    document.title = `Calendar · ${business || 'Stocksavvy'}`;
  }, [business]);

  useEffect(() => {
    if (homeData.getLoadedData()) return;
    let active = true;
    void homeData.load().then(
      (data) => { if (active) setForecastResult({ loader: homeData, data }); },
      () => { if (active) setForecastResult({ loader: homeData, data: null }); },
    );
    return () => { active = false; };
  }, [homeData]);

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

  // The next four weeks of holidays, for a quick read without paging months.
  const upcoming = useMemo(() => {
    const start = fromKey(todayKey);
    const year = start.getFullYear();
    const nearby = [...holidaysFor(year), ...holidaysFor(year + 1)];
    const items: { date: string; label: string }[] = [];
    for (let offset = 0; offset < 28; offset++) {
      const key = dateKey(
        new Date(year, start.getMonth(), start.getDate() + offset),
      );
      for (const h of nearby)
        if (h.date === key) items.push({ date: key, label: h.name });
    }
    return items.slice(0, 5);
  }, [todayKey]);

  // The next holiday, as the page's answer
  const next = upcoming[0];
  const daysToNext = next ? Math.round((fromKey(next.date).getTime() - fromKey(todayKey).getTime()) / 864e5) : 0;
  const when = daysToNext === 0 ? 'today' : daysToNext === 1 ? 'tomorrow' : `in ${daysToNext} days`;

  function select(key: string, focus = false) {
    const date = fromKey(key);
    moveFocus.current = focus;
    setSelected(key);
    setView({ year: date.getFullYear(), month: date.getMonth() });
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

  const selectedDate = fromKey(selected);
  const selectedHolidays = holidays.get(selected) ?? [];
  const weather = summarizeWeather(forecastData?.weather, selected);
  const usuallyClosed = !hours[selectedDate.getDay()].open;
  // The selected day is the one tab stop; if it is in another month, the first day takes it.
  const tabStop =
    selected.slice(0, 7) ===
    dateKey(new Date(view.year, view.month, 1)).slice(0, 7)
      ? selected
      : dateKey(new Date(view.year, view.month, 1));

  return (
    <>
      <header className="plan-toolbar">
        <div className="plan-heading">
          <h1>Calendar</h1>
          <h2 id="month-title" className="plan-date-label" aria-live="polite">
            {monthTitle.format(new Date(view.year, view.month, 1))}
          </h2>
        </div>
        <div className="plan-date">
          <button type="button" className="plan-today" onClick={() => select(todayKey)}>
            Today
          </button>
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <Arrow className="plan-arrow-back" />
          </button>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month">
            <Arrow />
          </button>
        </div>
      </header>
      <PageBand id="next-heading" eyebrow="Next four weeks" compact
        headline={next ? <><em>{next.label}</em> is {when}.</> : <>No holidays in the <em>next four weeks</em>.</>}
        detail={next ? `${upcoming.length} ${upcoming.length === 1 ? 'holiday' : 'holidays'} ahead. Choose a day below to see what is on it.` : 'Choose a day below to see what is on it.'}
        figures={next ? [
          { label: daysToNext === 1 ? 'Day to go' : 'Days to go', value: daysToNext, gold: true },
          { label: 'Holidays ahead', value: upcoming.length },
        ] : [{ label: 'Holidays ahead', value: 0 }]} />
    <div className="calendar">
      <section
        className="app-card calendar-month"
        aria-labelledby="month-title"
      >
        <div className="month-wrap">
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
                    const closed = !hours[date.getDay()].open;
                    const description = [
                      longDate.format(date),
                      key === todayKey ? 'today' : '',
                      closed ? 'closed' : '',
                      ...dayHolidays.map((h) => h.name),
                    ]
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <td key={key}>
                        <button
                          type="button"
                          data-date={key}
                          data-past={key < todayKey || undefined}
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
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="month-legend" aria-label="Legend">
          <li>
            <i className="holiday" />
            Holiday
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
              s.
            </p>
          )}

          {selectedHolidays.length > 0 ? (
            <ul className="day-items">
              {selectedHolidays.map((h) => (
                <li key={h.name} className="holiday">
                  <div>
                    <strong>{h.name}</strong>
                    <span>Holiday</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">No events on this day.</p>
          )}
          <div className="calendar-weather">
            <h3>Weather forecast</h3>
            <p>
              {weather || (forecastData === undefined
                ? 'Loading forecast…'
                : 'No forecast available for this day.')}
            </p>
          </div>
        </section>

        <section className="app-card upcoming-card" aria-labelledby="upcoming-title">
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
                    <span className="holiday">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">No holidays in the next four weeks.</p>
          )}
          <small className="storage-note">Holidays are U.S. dates.</small>
        </section>
      </div>
    </div>
    </>
  );
}
