import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import Arrow from '../components/shared/Arrow';
import Spinner from '../components/shared/Spinner';
import ChatAssistant from '../components/workspace/ChatAssistant';
import DailyPlanTable from '../components/home/DailyPlanTable';
import WeeklyPlanTable from '../components/home/WeeklyPlanTable';
import ItemPanel from '../components/home/ItemPanel';
import PageBand from '../components/workspace/PageBand';
import WorkspaceNav from '../components/workspace/WorkspaceNav';
import { openStatus, useStoreProfile } from '../helpers/settings/storeProfile';
import { loadHomeTheme, type HomeTheme } from '../helpers/settings/background';
import { dateKey } from '../helpers/calendar/holidays';
import type { NearbyEvent } from '../helpers/calendar/eventsAPI';
import { usePlans } from '../helpers/home/PlanContext';
import {
  emptyPlan,
  planSummary,
  latestWeekStart,
  mondayOf,
  recommended,
  sampleItems,
  slugOf,
  weekDays,
} from '../helpers/home/planData';
import type { Item } from '../helpers/home/planData';
import { useSession } from '../helpers/login/SessionContext';
import { useTabLoading } from '../helpers/shared/tabLoading';
import { signedQuantity } from '../helpers/home/signedQuantity';
import type { WeatherForecast } from '../helpers/home/weatherAPI';
import { summarizeWeather, weatherIcon } from '../helpers/home/weatherSummary';
import '../css/home.css';

export default function Home() {
  const [theme] = useState(loadHomeTheme);
  const { homeData, sessionReady, emailConfirmed } = useSession();
  const canLoad = sessionReady && emailConfirmed;
  const [attempt, setAttempt] = useState(0);
  const [failedAttempt, setFailedAttempt] = useState<{ loader: typeof homeData; attempt: number }>();
  const [loaded, setLoaded] = useState<{
    loader: typeof homeData;
    data: Awaited<ReturnType<typeof homeData.load>>;
  }>();
  const data = loaded?.loader === homeData ? loaded.data : homeData.getLoadedData();
  const hasError = failedAttempt?.loader === homeData && failedAttempt.attempt === attempt;
  useTabLoading(!sessionReady || (canLoad && !data && !hasError));

  useEffect(() => {
    if (!canLoad || homeData.getLoadedData()) return;
    let active = true;

    void homeData.load(dateKey(new Date())).then(
      (result) => { if (active) setLoaded({ loader: homeData, data: result }); },
      (error) => {
        if (active) {
          console.error('Could not load Home data.', error);
          setFailedAttempt({ loader: homeData, attempt });
        }
      },
    );

    return () => { active = false; };
  }, [homeData, attempt, canLoad]);

  if (sessionReady && !canLoad) return <Navigate to="/login" replace />;
  if (canLoad && data) {
    return (
      <HomeDashboard
        theme={theme}
        weather={data.weather}
        nearbyEvents={data.nearbyError ? null : data.nearbyEvents}
      />
    );
  }

  return (
    <main className={`plan-page home-loading${theme === 'dark' ? ' workspace-dark' : ''}`} data-theme={theme}>
      {canLoad && hasError ? (
        <>
          <p role="alert">Couldn’t get your store ready.</p>
          <button className="btn btn--primary" type="button" onClick={() => setAttempt(attempt + 1)}>
            Try again
          </button>
        </>
      ) : (
        <>
          <Spinner label="Getting your store ready" />
          <p aria-hidden="true">Getting your store ready</p>
        </>
      )}
    </main>
  );
}

function HomeDashboard({
  theme,
  weather,
  nearbyEvents,
}: {
  theme: HomeTheme;
  weather?: WeatherForecast;
  nearbyEvents: NearbyEvent[] | null;
}) {
  const [showAiIntro, setShowAiIntro] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const { plans, settings } = usePlans();
  const store = useStoreProfile();
  const [search, setSearch] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [view, setView] = useState<'day' | 'week'>('day');
  const [searchParams] = useSearchParams();
  const [dayOffset, setDayOffset] = useState<0 | 1>(() => {
    const requested = searchParams.get('day');
    if (requested === dateKey(now)) return 0;
    const tomorrow = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    if (requested === dateKey(tomorrow)) return 1;
    return 0;
  });

  // Dates and labels shared by the daily and weekly views.
  const targetDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + dayOffset,
  );
  const dayParam = dateKey(targetDay);
  const isTomorrow = dayOffset === 1;
  const key = targetDay.toDateString();
  const plan = plans[key] ?? emptyPlan;
  const week = view === 'week';
  const weekStart = mondayOf(weekAnchor);
  const canGoPrev = weekStart.getTime() > mondayOf(now).getTime();
  const canGoNext = weekStart.getTime() < latestWeekStart(now).getTime();
  const days = weekDays(weekStart);
  const short = (day: Date) =>
    day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const weekLabel = `${short(days[0])} – ${short(days[6])}`;
  const timeLabel = now.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  const storeStatus = store.name.trim() ? openStatus(store, now) : '';
  const clockAndStatus = (
    <span>
      <time dateTime={now.toISOString()}>{timeLabel}</time>
      {storeStatus && (
        <>
          <span aria-hidden="true">&nbsp;·&nbsp;</span>
          {storeStatus}
        </>
      )}
    </span>
  );
  const dateLabel = targetDay.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Build the prep list and daily summary from the current plan.
  const plannedQuantity = (item: Item, day: Date) =>
    Number(
      plans[day.toDateString()]?.quantities[item.name] ||
        recommended(item, day, settings),
    );
  const items = sampleItems.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const weekdayName = targetDay.toLocaleDateString(undefined, {
    weekday: 'long',
  });
  const {
    rows: itemRows,
    usualTotal,
    planTotal,
    pct: planPct,
  } = planSummary(sampleItems, targetDay, settings, (item) =>
    plannedQuantity(item, targetDay),
  );
  const headline =
    Math.abs(planPct) < 3 ? (
      <>
        A <em>usual {weekdayName}</em>: prep your normal amounts.
      </>
    ) : (
      <>
        Prep{' '}
        <em>
          {Math.abs(planPct)}% {planPct > 0 ? 'more' : 'less'}
        </em>{' '}
        than a usual {weekdayName}.
      </>
    );
  const maxRec = Math.max(...itemRows.map((row) => row.total), 1);
  const biggestLift = itemRows.reduce(
    (best, row) =>
      row.total - row.baseline > best.change
        ? { name: row.item.name, change: row.total - row.baseline }
        : best,
    { name: '', change: 0 },
  ).name;
  const selected = sampleItems.find((item) => item.name === selectedName); // nothing is open until the owner picks an item
  // The panel stays mounted while it slides away, so it keeps showing the last item it had
  const lastSelected = useRef(selected);
  if (selected) lastSelected.current = selected;
  const shown = selected ?? lastSelected.current;
  const activeFactors: { label: string; text: string; title?: string; icon?: { src: string; alt: string } }[] = [];
  const storeDayHours = store.hours[targetDay.getDay()];
  const weatherSummary = summarizeWeather(weather, dayParam, storeDayHours);
  if (weatherSummary) {
    const icon = weatherIcon(weather, dayParam, storeDayHours);
    activeFactors.push({
      label: 'Weather forecast',
      text: weatherSummary,
      title: icon ? `${icon.alt} · Forecast during store hours` : 'Forecast during store hours',
      icon,
    });
  }
  if (nearbyEvents !== null) {
    const localCount = nearbyEvents.filter((event) => event.local_date === dayParam).length;
    activeFactors.push({
      label: 'Local events',
      text: `${localCount} in the area`,
      title: `${localCount} local ${localCount === 1 ? 'event' : 'events'} on ${dateLabel}`,
    });
  }
  const valid = Object.values(plan.quantities).every(
    (value) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)),
  );

  useEffect(() => {
    document.title = `Daily plan · ${isTomorrow ? 'Tomorrow' : 'Today'}, ${dateLabel}`;
  }, [isTomorrow, dateLabel]);

  // Keep the chosen row in view when the table scrolls. Only the table moves, never the page.
  useEffect(() => {
    const row = document.querySelector<HTMLElement>(
      '.prep-row[data-selected="true"]',
    );
    const box = row?.closest<HTMLElement>('.prep-body');
    if (!row || !box || box.scrollHeight <= box.clientHeight) return;
    const rowBox = row.getBoundingClientRect(),
      view = box.getBoundingClientRect();
    if (rowBox.top < view.top) box.scrollTop -= view.top - rowBox.top;
    else if (rowBox.bottom > view.bottom)
      box.scrollTop += rowBox.bottom - view.bottom;
  }, [selectedName]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowAiIntro(false), 5600);
    return () => window.clearTimeout(timer);
  }, []);

  function changeWeek(offset: number) {
    if (offset < 0 && !canGoPrev) return;
    if (offset > 0 && !canGoNext) return;
    const next = new Date(weekAnchor);
    next.setDate(next.getDate() + offset * 7);
    setWeekAnchor(next);
    setSearch('');
  }

  return (
    <div
      className={
        theme === 'dark'
          ? 'plan-page home-page workspace-dark'
          : 'plan-page home-page'
      }
      data-theme={theme}
    >
      <WorkspaceNav />

      <main className="plan-main">
        <header className="plan-toolbar">
          <div className="plan-heading">
            <h1>{week ? 'Weekly plan' : 'Daily plan'}</h1>
            {!week && (
              <span className="plan-date-label">
                <strong className="plan-day-emphasis">
                  {isTomorrow ? 'Tomorrow' : 'Today'}
                </strong>
                , {dateLabel}
              </span>
            )}
          </div>
          <div className="plan-nav">
            {!week && (
              <div className="plan-view" role="group" aria-label="Plan day">
                <button
                  aria-pressed={!isTomorrow}
                  onClick={() => setDayOffset(0)}
                >
                  Today
                </button>
                <button
                  aria-pressed={isTomorrow}
                  onClick={() => setDayOffset(1)}
                >
                  Tomorrow
                </button>
              </div>
            )}
            {/* The week picker takes the Today/Tomorrow slot, so Day / Week stays put when switching */}
            {week && (
              <div className="plan-date">
                <button
                  aria-label="Previous week"
                  disabled={!canGoPrev}
                  onClick={() => changeWeek(-1)}
                >
                  <Arrow className="plan-arrow-back" />
                </button>
                <span>{weekLabel}</span>
                <button
                  aria-label="Next week"
                  disabled={!canGoNext}
                  onClick={() => changeWeek(1)}
                >
                  <Arrow />
                </button>
              </div>
            )}
            <div className="plan-view" role="group" aria-label="Plan range">
              <button aria-pressed={!week} onClick={() => setView('day')}>
                Day
              </button>
              <button aria-pressed={week} onClick={() => setView('week')}>
                Week
              </button>
            </div>
          </div>
        </header>

        {!week && (
          <PageBand
            id="answer-heading"
            eyebrow={clockAndStatus}
            live={storeStatus.startsWith('Closes in')}
            headline={headline}
            chips={activeFactors}
            figures={[
              { label: 'Units to prep', value: planTotal },
              {
                label: `vs usual ${weekdayName}`,
                value: signedQuantity(planTotal - Math.round(usualTotal)),
                gold: planTotal > usualTotal,
              },
            ]}
          />
        )}

        <div className="plan-grid" data-single={week || !selected}>
          <section
            aria-labelledby="prep-heading"
            className="prep-sheet"
            data-daily={!week}
          >
            <div className="prep-heading">
              <div>
                <h2 id="prep-heading">
                  {week ? (
                    'What to prepare this week'
                  ) : (
                    <span className="prep-ai" data-intro={showAiIntro}>
                      AI Recommendations
                    </span>
                  )}
                </h2>
              </div>
              <input
                type="search"
                aria-label="Search items"
                placeholder="Search items"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="prep-body">
              {week ? (
                <WeeklyPlanTable
                  days={days}
                  items={items}
                  plans={plans}
                  now={now}
                  plannedQuantity={plannedQuantity}
                />
              ) : (
                <DailyPlanTable
                  items={items}
                  day={targetDay}
                  plan={plan}
                  settings={settings}
                  selectedName={selectedName}
                  biggestLift={biggestLift}
                  maxRecommended={maxRec}
                  onSelect={(name) => setSelectedName(selectedName === name ? '' : name)}
                />
              )}
              {items.length === 0 && (
                <p role="status">
                  No items match “{search}”. Clear the search to see all{' '}
                  {sampleItems.length} items.
                </p>
              )}
              {!valid && !week && (
                <p role="status">
                  Open the item details and enter a whole number for each
                  quantity to confirm the plan.
                </p>
              )}
            </div>
            {week && (
              <div className="prep-foot">
                <p className="plan-note">
                  {clockAndStatus}
                </p>
              </div>
            )}
          </section>
          {!week && (
            <aside
              className="plan-detail"
              aria-label="Selected item"
              data-open={!!selected}
              inert={!selected}
            >
              {shown && (
                <ItemPanel
                  key={shown.name + key}
                  item={shown}
                  day={targetDay}
                  headingId="detail-title"
                  footer={
                    <Link
                      className="plan-detail-more"
                      to={`/home/${slugOf(shown.name)}?day=${dayParam}`}
                    >
                      Full history and details
                      <Arrow />
                    </Link>
                  }
                />
              )}
            </aside>
          )}
        </div>
      </main>
      <ChatAssistant />
    </div>
  );
}
