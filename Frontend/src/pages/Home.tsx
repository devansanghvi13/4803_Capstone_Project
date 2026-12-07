import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import Arrow from '../components/shared/Arrow';
import ChatAssistant from '../components/workspace/ChatAssistant';
import WorkspaceLoading from '../components/workspace/WorkspaceLoading';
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
import { exportDailyPlan, exportWeeklyPlan } from '../helpers/home/exportPlan';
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
        <WorkspaceLoading />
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
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const wasExpanded = useRef(false);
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
  const openingStatus = storeStatus ? (storeStatus.startsWith('Closes in') ? 'open' : 'closed') : undefined;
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
  const searchTerm = search.trim().toLowerCase();
  const visibleRows = itemRows.filter(({ item }) =>
    item.name.toLowerCase().includes(searchTerm),
  );
  const rankedRows = week
    ? visibleRows.map(({ item }) => ({
        item,
        total: days.reduce((sum, day) => sum + plannedQuantity(item, day), 0),
      }))
    : visibleRows;
  rankedRows.sort((a, b) => b.total - a.total || a.item.name.localeCompare(b.item.name));
  const items = rankedRows.map(({ item }) => item);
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
  const activeFactors: { label: string; text: string; title?: string; icon?: { src: string; alt: string }; pulse?: boolean }[] = [];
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
      pulse: localCount > 0,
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

  useEffect(() => {
    if (!expanded) {
      if (wasExpanded.current) expandButton.current?.focus();
      wasExpanded.current = false;
      return;
    }
    wasExpanded.current = true;
    const behind = document.querySelectorAll('.workspace-nav, .plan-toolbar, .plan-answer');
    behind.forEach((element) => element.setAttribute('inert', ''));
    const wide = window.matchMedia('(min-width: 851px)');
    const closeIfNarrow = () => { if (!wide.matches) setExpanded(false); };
    closeIfNarrow();
    wide.addEventListener('change', closeIfNarrow);
    return () => {
      behind.forEach((element) => element.removeAttribute('inert'));
      wide.removeEventListener('change', closeIfNarrow);
    };
  }, [expanded]);

  function handleExport() {
    if (items.length === 0) return;
    if (week) exportWeeklyPlan(items, days, plannedQuantity);
    else exportDailyPlan(items, targetDay, dayParam, plan, settings);
  }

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
            status={openingStatus}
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

        {expanded && <div className="panel-backdrop" aria-hidden="true" onClick={() => setExpanded(false)} />}
        <div
          className="plan-grid"
          data-single={week || !selected}
          data-expanded={expanded || undefined}
          role={expanded ? 'dialog' : undefined}
          aria-modal={expanded || undefined}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && expanded) setExpanded(false);
          }}
        >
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
              <div className="prep-heading-actions">
                <input
                  type="search"
                  aria-label="Search items"
                  placeholder="Search items"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <button
                  type="button"
                  className="plan-secondary prep-export"
                  onClick={handleExport}
                  disabled={items.length === 0}
                  title="Export prep sheet as CSV"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 2.5v8M5 7.5l3 3 3-3M3 13.5h10" />
                  </svg>
                  Export
                </button>
                <button
                  type="button"
                  ref={expandButton}
                  className="panel-expand"
                  data-on={expanded || undefined}
                  onClick={() => setExpanded((value) => !value)}
                  aria-label={expanded ? 'Close the expanded view' : 'Expand AI Recommendations'}
                  title={expanded ? 'Close (Esc)' : 'Expand'}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    {expanded ? (
                      <path d="M9.5 2.5v4h4M6.5 13.5v-4h-4M9.5 6.5l4-4M6.5 9.5l-4 4" />
                    ) : (
                      <path d="M10 2h4v4M6 14H2v-4M14 2l-4.5 4.5M2 14l4.5-4.5" />
                    )}
                  </svg>
                </button>
              </div>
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
                <p className="plan-note answer-status" data-status={openingStatus}>
                  {openingStatus && <i aria-hidden="true" />}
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
                  showTitle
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
