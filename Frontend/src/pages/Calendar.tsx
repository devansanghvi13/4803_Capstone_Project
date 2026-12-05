import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import DayPanel, { type UpcomingItem } from '../components/calendar/DayPanel';
import Arrow from '../components/shared/Arrow';
import PageBand from '../components/workspace/PageBand';
import WorkspaceLoading from '../components/workspace/WorkspaceLoading';
import {
  dateKey,
  fromKey,
  holidaysFor,
  type Holiday,
} from '../helpers/calendar/holidays';
import { impactLabel, useCustomEvents, type CustomEvent } from '../helpers/calendar/customEvents';
import { longDate, monthTitle, nearbyDetail } from '../helpers/calendar/eventFormat';
import { dayWeatherBadge, summarizeWeather, weatherIcon } from '../helpers/home/weatherSummary';
import { useSession } from '../helpers/login/SessionContext';
import { useTabLoading } from '../helpers/shared/tabLoading';
import { dayNames, useStoreProfile } from '../helpers/settings/storeProfile';

const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function nearbyTraffic(count: number): 'high' | 'medium' | 'low' {
  if (count >= 5) return 'high';
  if (count >= 3) return 'medium';
  return 'low';
}

export default function Calendar() {
  const todayKey = dateKey(new Date());
  const [selected, setSelected] = useState(todayKey);
  const [view, setView] = useState(() => {
    const today = new Date();
    return { year: today.getFullYear(), month: today.getMonth() };
  });
  const { name, hours } = useStoreProfile();
  const { homeData } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [failedAttempt, setFailedAttempt] = useState<{ loader: typeof homeData; attempt: number }>();
  const [forecastResult, setForecastResult] = useState<{
    loader: typeof homeData;
    data: Awaited<ReturnType<typeof homeData.load>>;
  }>();
  const forecastData = forecastResult?.loader === homeData
    ? forecastResult.data
    : homeData.getLoadedData();
  const hasError = failedAttempt?.loader === homeData && failedAttempt.attempt === attempt;
  const nearbyEvents = forecastData?.nearbyEvents ?? [];
  const nearbyError = forecastData?.nearbyError ?? false;
  const business = name.trim();
  const grid = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);
  const customEvents = useCustomEvents();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false); // the day panel fills the page over a blurred backdrop

  useEffect(() => {
    document.title = `Calendar · ${business || 'Stocksavvy'}`;
  }, [business]);

  useTabLoading(!forecastData && !hasError);

  useEffect(() => {
    if (homeData.getLoadedData()) return;
    let active = true;
    void homeData.load(todayKey).then(
      (data) => { if (active) setForecastResult({ loader: homeData, data }); },
      () => { if (active) setFailedAttempt({ loader: homeData, attempt }); },
    );
    return () => { active = false; };
  }, [homeData, todayKey, attempt]);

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

  const eventsByDate = useMemo(() => {
    const byDate = new Map<string, CustomEvent[]>();
    for (const event of customEvents)
      byDate.set(event.date, [...(byDate.get(event.date) ?? []), event]);
    return byDate;
  }, [customEvents]);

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

  // The next four weeks, day by day: holidays, then your own events, then nearby events nearest first.
  // A busy day shows its two nearest and one line for the rest, so nearby listings cannot crowd out the others.
  const upcoming = useMemo(() => {
    const start = fromKey(todayKey);
    const year = start.getFullYear();
    const nearby = [...holidaysFor(year), ...holidaysFor(year + 1)];
    const items: UpcomingItem[] = [];
    for (let offset = 0; offset < 28; offset++) {
      const key = dateKey(
        new Date(year, start.getMonth(), start.getDate() + offset),
      );
      for (const h of nearby)
        if (h.date === key) items.push({ id: `holiday-${key}-${h.name}`, date: key, label: h.name, kind: 'holiday' });
      for (const e of eventsByDate.get(key) ?? [])
        items.push({ id: `own-${e.id}`, date: key, label: e.name, kind: 'own', impact: e.impact, detail: `${impactLabel[e.impact]} impact` });
      const local = nearbyEvents.filter(event => event.local_date === key);
      for (const event of local.slice(0, 2))
        items.push({ id: `nearby-${event.id}`, date: key, label: event.name, kind: 'nearby', eventId: event.id, detail: nearbyDetail(event, forecastData?.weather?.timezone) });
      if (local.length > 2)
        items.push({ id: `more-${key}`, date: key, label: `${local.length - 2} more nearby`, kind: 'more' });
    }
    return items;
  }, [todayKey, eventsByDate, nearbyEvents, forecastData]);

  // The page's answer is a count, never a listing's name: scraped titles are long and are not ours to headline.
  // Events are nearby listings and your own; holidays are mentioned beside the count rather than added to it.
  const soon = useMemo(() => {
    const start = fromKey(todayKey);
    const days = new Set(
      [0, 1, 2].map(offset => dateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset))),
    );
    return {
      nearby: nearbyEvents.filter(event => days.has(event.local_date)).length,
      own: customEvents.filter(event => days.has(event.date)).length,
      holidays: upcoming.filter(item => item.kind === 'holiday' && days.has(item.date)).length,
    };
  }, [todayKey, nearbyEvents, customEvents, upcoming]);
  const soonCount = soon.nearby + soon.own;
  const soonDetail = [
    soon.nearby > 0 && `${soon.nearby} nearby`,
    soon.own > 0 && `${soon.own} of your own`,
    soon.holidays > 0 && `${soon.holidays} ${soon.holidays === 1 ? 'holiday' : 'holidays'}`,
  ].filter(Boolean).join(', ');

  function select(key: string, focus = false, eventId: string | null = null) {
    const date = fromKey(key);
    moveFocus.current = focus;
    setExpandedId(eventId);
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

  const selectedNearby = nearbyEvents.filter(event => event.local_date === selected);
  const selectedDate = fromKey(selected);
  const selectedHolidays = holidays.get(selected) ?? [];
  const selectedEvents = eventsByDate.get(selected) ?? [];

  const weather = summarizeWeather(forecastData?.weather, selected);
  const selectedWeatherIcon = weatherIcon(forecastData?.weather, selected);
  const usuallyClosed = !hours[selectedDate.getDay()].open;
  // The selected day is the one tab stop; if it is in another month, the first day takes it.
  const tabStop =
    selected.slice(0, 7) ===
    dateKey(new Date(view.year, view.month, 1)).slice(0, 7)
      ? selected
      : dateKey(new Date(view.year, view.month, 1));

  if (!forecastData) {
    return (
      <div className="calendar-loading">
        {hasError ? (
          <>
            <p role="alert">Couldn’t load the calendar.</p>
            <button className="btn btn--primary" type="button" onClick={() => setAttempt(attempt + 1)}>
              Try again
            </button>
          </>
        ) : (
          <WorkspaceLoading />
        )}
      </div>
    );
  }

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
      <PageBand id="next-heading" eyebrow="Next 3 days"
        headline={soonCount > 0
          ? <><em>{soonCount} {soonCount === 1 ? 'nearby event' : 'nearby events'}</em> in the next 3 days.</>
          : <>No events in the <em>next 3 days</em>.</>}
        detail={`${soonDetail ? `${soonDetail}. ` : ''}Choose a day below to see what is on it or to add your own event.`}
        figures={[
          { label: 'Nearby local events', value: soon.nearby, gold: soon.nearby > 0 },
          { label: 'Your created events', value: soon.own },
        ]} />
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
                    const dayEvents = eventsByDate.get(key) ?? [];
                    const localListings = nearbyEvents.filter(event => event.local_date === key);
                    const dayWeather = dayWeatherBadge(forecastData?.weather, key);
                    const closed = !hours[date.getDay()].open;
                    const description = [
                      longDate.format(date),
                      key === todayKey ? 'today' : '',
                      closed ? 'closed' : '',
                      dayWeather ? `${dayWeather.temp}, ${dayWeather.summary}` : '',
                      ...dayHolidays.map((h) => h.name),
                      ...localListings.map(event => event.name),
                      ...dayEvents.map((e) => `${e.name}, ${e.impact} impact`),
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
                          <span className="day-top">
                            <span className="day-number">{date.getDate()}</span>
                            {dayWeather && (
                              <span className="day-cell-weather" aria-hidden="true" title={dayWeather.summary}>
                                {dayWeather.icon && <img src={dayWeather.icon.src} alt="" />}
                                <span>{dayWeather.temp}</span>
                              </span>
                            )}
                          </span>
                          <span className="day-marks" aria-hidden="true">
                            {dayHolidays.map((h) => (
                              <span key={h.name} className="mark holiday">
                                {h.name}
                              </span>
                            ))}
                            {localListings.length > 0 && (
                              <span className="mark nearby" data-traffic={nearbyTraffic(localListings.length)}>
                                {localListings.length} nearby
                              </span>
                            )}
                            {dayEvents.map((e) => (
                              <span key={e.id} className="mark event" data-impact={e.impact}>
                                {e.name}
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
            <i className="event" />
            Your event
          </li>
          <li>
            <i className="nearby" data-traffic="high" />
            Busy (5+)
          </li>
          <li>
            <i className="nearby" data-traffic="medium" />
            Moderate (3–4)
          </li>
          <li>
            <i className="nearby" data-traffic="low" />
            Low (1–2)
          </li>
          <li>
            <i className="closed" />
            Closed
          </li>
        </ul>
      </section>

      <div className="calendar-side">
        <DayPanel
          selected={selected}
          todayKey={todayKey}
          holidays={selectedHolidays}
          nearby={selectedNearby}
          nearbyError={nearbyError}
          customEvents={selectedEvents}
          storeZone={forecastData?.weather?.timezone}
          usuallyClosed={usuallyClosed}
          weather={weather}
          weatherIcon={selectedWeatherIcon}
          forecastLoading={false}
          upcoming={upcoming}
          expandedId={expandedId}
          onExpand={setExpandedId}
          onSelectDate={(date, eventId) => select(date, false, eventId ?? null)}
          expanded={expanded}
          onToggleExpanded={() => setExpanded(value => !value)}
        />
      </div>
    </div>
    </>
  );
}
