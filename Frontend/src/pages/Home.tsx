import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Arrow from '../components/Arrow';
import ChatAssistant from '../components/ChatAssistant';
import PlanSidebar from '../components/PlanSidebar';
import { loadHomeTheme } from '../helpers/background';
import { dateKey } from '../helpers/holidays';
import { usePlans } from '../helpers/PlanContext';
import { confidenceLevel, emptyPlan, latestWeekStart, mondayOf, recommended, sampleItems, slugOf, weekDays, whyText } from '../helpers/planData';
import type { Item } from '../helpers/planData';
import { openStatus, useStoreProfile } from '../helpers/storeProfile';
import '../css/home.css';

// Sample factors for the demo shop. Upgrade path: the weather, local events and holiday feeds.
const factors = [
  { label: 'Weather', title: 'Rain likely \u00b7 58\u00b0F', detail: '70% chance after 11 AM', icon: 'M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 7.5 4.5 4.5 0 0 1 17.5 15M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5' },
  { label: 'Local event', title: 'GT home football', detail: '0.8 mi \u00b7 kickoff 3:30 PM', icon: 'M5 21V4m0 1h11l-2 4 2 4H5' },
  { label: 'Campus', title: 'Georgia Tech in session', detail: 'Normal student traffic', icon: 'M3 10l9-5 9 5-9 5-9-5zM7 12.5V17c0 1 2.2 2 5 2s5-1 5-2v-4.5' },
  { label: 'Holiday', title: 'No holiday today', detail: 'No holiday effect', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
];

export default function Home() {
  const [theme] = useState(loadHomeTheme);
  const [showAiIntro, setShowAiIntro] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const { plans, settings } = usePlans();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState('');
  const [view, setView] = useState<'day' | 'week'>('day');
  const store = useStoreProfile();
  const closesIn = openStatus(store, now);
  const [searchParams] = useSearchParams();
  const [dayOffset, setDayOffset] = useState<0 | 1>(() => {
    const requested = searchParams.get('day');
    if (requested === dateKey(now)) return 0;
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    if (requested === dateKey(tomorrow)) return 1;
    const status = openStatus(store, now);
    return status === 'Closed for the day' || status === 'Closed today' ? 1 : 0;
  });
  const navigate = useNavigate();
  const targetDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
  const dayParam = dateKey(targetDay);
  const isTomorrow = dayOffset === 1;
  const key = targetDay.toDateString();
  const todayKey = now.toDateString();
  const plan = plans[key] ?? emptyPlan;
  const week = view === 'week';
  const weekStart = mondayOf(weekAnchor);
  const canGoPrev = weekStart.getTime() > mondayOf(now).getTime();
  const canGoNext = weekStart.getTime() < latestWeekStart(now).getTime();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days = weekDays(weekStart);
  const short = (day: Date) => day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const weekLabel = `${short(days[0])} – ${short(days[6])}`;
  const timeLabel = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const dateLabel = targetDay.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  useEffect(() => { document.title = `Daily plan · ${isTomorrow ? 'Tomorrow' : 'Today'}, ${dateLabel}`; }, [isTomorrow, dateLabel]);
  const plannedQuantity = (item: Item, day: Date) => Number(plans[day.toDateString()]?.quantities[item.name] || recommended(item, day, settings));
  const items = sampleItems.filter(item => item.name.toLowerCase().includes(search.trim().toLowerCase()));
  const valid = Object.values(plan.quantities).every(value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)));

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
    setExpanded('');
    setSearch('');
  }

  return (
    <div className={theme === 'dark' ? 'plan-page home-page workspace-dark' : 'plan-page home-page'} data-theme={theme}>
      <PlanSidebar />

      <main className="plan-main">
        <div className="prep-sheet" data-daily={!week}>
        <header className="plan-toolbar">
            <div className="plan-heading">
              <h1>{week ? 'Weekly plan' : 'Daily plan'}</h1>
              {!week && (
                <span className="plan-date-label">
                  <strong className="plan-day-emphasis">
                    {isTomorrow ? 'Tomorrow' : 'Today'}
                  </strong>, {dateLabel}
                </span>
              )}
            </div>
            <div className="plan-nav">
              {!week && (
                <div className="plan-view" role="group" aria-label="Plan day">
                  <button aria-pressed={!isTomorrow} onClick={() => setDayOffset(0)}>Today</button>
                  <button aria-pressed={isTomorrow} onClick={() => setDayOffset(1)}>Tomorrow</button>
                </div>
              )}
              <div className="plan-view" role="group" aria-label="Plan range">
                <button aria-pressed={!week} onClick={() => setView('day')}>Day</button>
                <button aria-pressed={week} onClick={() => { setView('week'); setExpanded(''); }}>Week</button>
              </div>
              {week && <div className="plan-date">
                <button aria-label="Previous week" disabled={!canGoPrev} onClick={() => changeWeek(-1)}><Arrow className="plan-arrow-back" /></button>
                <span>{weekLabel}</span>
                <button aria-label="Next week" disabled={!canGoNext} onClick={() => changeWeek(1)}><Arrow /></button>
              </div>}
            </div>
        </header>

        {!week && <section aria-labelledby="factors-heading" className="factors">
          <h2 id="factors-heading">{isTomorrow ? 'Tomorrow’s factors' : 'Today’s factors'}</h2>
          <ul className="factor-list">
            {factors.map(factor => <li className="factor" key={factor.label} title={factor.detail}>
              <span className="factor-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d={factor.icon} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="factor-text">
                <strong><span className="sr-only">{factor.label}: </span>{factor.title}</strong>
                <span>{factor.detail}</span>
              </span>
            </li>)}
          </ul>
        </section>}

        <section aria-labelledby="prep-heading" className="prep-section">
          <div className="prep-heading">
            <div>
              <h2 id="prep-heading">{week ? 'What to prepare this week' : <span className="prep-ai" data-intro={showAiIntro}>AI Recommendations</span>}</h2>
            </div>
            <input type="search" aria-label="Search items" placeholder="Search items" value={search} onChange={event => setSearch(event.target.value)} />
          </div>
          <div className="prep-body">
          {week ? <div className="prep-scroll"><table className="prep-table prep-week">
            <thead><tr><th scope="col">Item</th>
              {days.map(day => <th scope="col" key={day.toDateString()} data-selected={day.toDateString() === todayKey} data-past={day.getTime() < todayStart || undefined}>
                <div className="week-day">
                  <span>{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                  <strong>{day.getDate()}</strong>
                  <small>{plans[day.toDateString()]?.confirmed ? 'Confirmed' : 'Draft'}</small>
                </div>
              </th>)}
              <th scope="col" className="prep-total">Week total</th>
            </tr></thead>
            <tbody>{items.map(item => <tr key={item.name}>
              <th scope="row">{item.name}<small>{item.unit}</small></th>
              {days.map(day => <td className="prep-number" key={day.toDateString()} data-selected={day.toDateString() === todayKey} data-past={day.getTime() < todayStart || undefined}>{plannedQuantity(item, day)}</td>)}
              <td className="prep-number prep-total">{days.reduce((sum, day) => sum + plannedQuantity(item, day), 0)}</td>
            </tr>)}</tbody>
          </table></div> : <table className="prep-table">
            <thead><tr><th scope="col">Item</th>
              <th scope="col">Recommended</th><th scope="col" className="prep-confidence">Confidence</th>
              <th scope="col">Details</th>
            </tr></thead>
            <tbody>{items.map(item => {
              const rec = recommended(item, targetDay, settings);
              const quantity = plan.quantities[item.name] ?? String(rec);
              const isAdjusted = quantity !== '' && Number(quantity) !== rec;
              return <Fragment key={item.name}>
                <tr className="prep-row" onClick={event => { if (!(event.target as HTMLElement).closest('input, button, a')) navigate(`/home/${slugOf(item.name)}?day=${dayParam}`); }}>
                  <th scope="row"><Link className="prep-item-link" to={`/home/${slugOf(item.name)}?day=${dayParam}`}>{item.name}</Link><small>{item.unit}{isAdjusted && <span className="prep-adjusted"> · Adjusted</span>}</small></th>
                  <td className="prep-number">{rec}</td>
                  <td className="prep-confidence">
                    <span className="prep-meter" data-level={confidenceLevel[item.confidence]} aria-hidden="true"><i /><i /><i /></span>
                    {item.confidence}
                  </td>
                  <td><button className="prep-why" aria-label={'Why this quantity for ' + item.name + '?'} aria-expanded={expanded === item.name}
                    onClick={() => setExpanded(expanded === item.name ? '' : item.name)}>
                    Why?<span className="prep-chevron" aria-hidden="true" />
                  </button></td>
                </tr>
                <tr className="prep-detail" data-open={expanded === item.name}>
                  <td colSpan={4}><div className="prep-detail-body" inert={expanded !== item.name}><div><p><strong>{item.confidence} confidence.</strong> {whyText(item, settings)}</p></div></div></td>
                </tr>
              </Fragment>;
            })}</tbody>
          </table>}
          {items.length === 0 && <p role="status">No items match “{search}”. Clear the search to see all {sampleItems.length} items.</p>}
          {!valid && !week && <p role="status">Open the item details and enter a whole number for each quantity to confirm the plan.</p>}
          </div>
          <div className="prep-foot">
            <p className="plan-note"><time dateTime={now.toISOString()}>{timeLabel}</time> · {closesIn}</p>
          </div>
        </section>
        </div>
      </main>
      <ChatAssistant />
    </div>
  );
}
