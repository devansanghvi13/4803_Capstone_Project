import { Fragment, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import Arrow from '../components/Arrow';
import ChatAssistant from '../components/ChatAssistant';
import PlanSidebar from '../components/PlanSidebar';
import { glowPointer } from '../helpers/glowPointer';
import { usePlans } from '../helpers/PlanContext';
import { confidenceLevel, driversText, emptyPlan, recommended, sampleItems, slugOf } from '../helpers/planData';
import type { Item, Plan } from '../helpers/planData';
import '../css/home.css';

const mondayOf = (day: Date) => {
  const monday = new Date(day); // weeks run Monday to Sunday
  monday.setHours(0, 0, 0, 0);
  monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return monday;
};

// Sample closing time for the demo shop. Upgrade path: read the store's hours from Settings.
const closesAt = { hour: 17, minute: 0 };

const factors = [
  { label: 'Weather', title: 'Rain likely · 58°F', detail: '70% chance after 11 AM', icon: 'M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 7.5 4.5 4.5 0 0 1 17.5 15M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5' },
  { label: 'Local event', title: 'GT home football', detail: '0.8 mi · kickoff 3:30 PM', icon: 'M5 21V4m0 1h11l-2 4 2 4H5' },
  { label: 'Campus', title: 'Georgia Tech in session', detail: 'Normal student traffic', icon: 'M3 10l9-5 9 5-9 5-9-5zM7 12.5V17c0 1 2.2 2 5 2s5-1 5-2v-4.5' },
  { label: 'Holiday', title: 'No holiday today', detail: 'No holiday effect', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
];

export default function Home() {
  const [now, setNow] = useState(() => new Date()); // Day view is always today
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const { plans, setPlan } = usePlans();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState('');
  const [kitchen, setKitchen] = useState(false);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [full, setFull] = useState(false);
  const navigate = useNavigate();
  const key = now.toDateString();
  const plan = plans[key] ?? emptyPlan;
  const week = view === 'week';
  const weekStart = mondayOf(weekAnchor);
  // Next week's plan is calculated on Sunday, so the owner never sees more than one week ahead.
  const lastWeekStart = mondayOf(now);
  if (now.getDay() === 0) lastWeekStart.setDate(lastWeekStart.getDate() + 7);
  const canGoNext = weekStart.getTime() < lastWeekStart.getTime();
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    return day;
  });
  const short = (day: Date) => day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const weekLabel = `${short(days[0])} – ${short(days[6])}`;
  const timeLabel = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const closing = new Date(now);
  closing.setHours(closesAt.hour, closesAt.minute, 0, 0);
  const minutesLeft = Math.round((closing.getTime() - now.getTime()) / 60000);
  const closesIn = minutesLeft <= 0 ? 'Closed for the day' : `Closes in ${minutesLeft >= 60 ? Math.floor(minutesLeft / 60) + ' h ' : ''}${minutesLeft % 60} min`;
  const plannedQuantity = (item: Item, day: Date) => Number(plans[day.toDateString()]?.quantities[item.name] || recommended(item, day));
  const filtered = sampleItems.filter(item => item.name.toLowerCase().includes(search.trim().toLowerCase()));
  const items = kitchen ? sampleItems : filtered;
  const valid = Object.values(plan.quantities).every(value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)));

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // While the sheet fills the screen, the page behind it must not scroll.
  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [full]);

  // The sheet morphs between card and full screen; without View Transitions (or with reduced motion) it just swaps.
  function toggleFull() {
    const next = !full;
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return setFull(next);
    document.startViewTransition(() => flushSync(() => setFull(next)));
  }

  function updatePlan(next: Plan) {
    setPlan(key, next);
  }

  function changeWeek(offset: number) {
    if (offset > 0 && !canGoNext) return;
    const next = new Date(weekAnchor);
    next.setDate(next.getDate() + offset * 7);
    setWeekAnchor(next);
    setExpanded('');
    setSearch('');
  }

  return (
    <div className="plan-page">
      <PlanSidebar />

      <main className="plan-main">
        {/* One matte panel: the toolbar and events on top, the prep table below */}
        <div className="prep-sheet" data-full={full} onKeyDown={event => { if (event.key === 'Escape' && full) toggleFull(); }}>
        <div className="plan-band">
          <div className="plan-toolbar">
            <div className="plan-heading">
              <h1>{kitchen ? 'Kitchen view' : week ? 'Weekly plan' : 'Daily plan'}</h1>
              {!week && <span className="plan-status" data-confirmed={plan.confirmed} role="status">{plan.confirmed ? 'Confirmed' : 'Draft'}</span>}
            </div>
            <div className="plan-nav">
              {!kitchen && <div className="plan-view" role="group" aria-label="Plan range">
                <button aria-pressed={!week} onClick={() => setView('day')}>Day</button>
                <button aria-pressed={week} onClick={() => { setView('week'); setExpanded(''); }}>Week</button>
              </div>}
              {week && <div className="plan-date">
                <button aria-label="Previous week" onClick={() => changeWeek(-1)}><Arrow className="plan-arrow-back" /></button>
                <span>{weekLabel}</span>
                <button aria-label={canGoNext ? 'Next week' : 'Next week, available Sunday'} title={canGoNext ? undefined : 'Next week’s plan is calculated on Sunday'} disabled={!canGoNext} onClick={() => changeWeek(1)}><Arrow /></button>
              </div>}
            </div>
            <div className="plan-actions">
              {!week && <button className="plan-secondary glow-pastel" {...glowPointer} onClick={() => setKitchen(!kitchen)}>{kitchen ? 'Back to plan' : 'Kitchen view'}</button>}
              {week ? <button className="button button-small" onClick={() => window.print()}>Print week</button> : kitchen ? <button className="button button-small" onClick={() => window.print()}>Print sheet</button> :
                <button className="button button-small button-glow" {...glowPointer} disabled={!valid}
                  onClick={() => updatePlan({ ...plan, confirmed: !plan.confirmed })}>
                  {plan.confirmed ? 'Edit plan' : 'Confirm plan'}
                </button>}
            </div>
          </div>

        {!kitchen && !week && <section aria-labelledby="factors-heading" className="factors">
          <h2 id="factors-heading">Today’s factors</h2>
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
        </div>

        <section aria-labelledby="prep-heading" className="prep-section">
          <div className="prep-heading"><h2 id="prep-heading">{week ? 'What to prepare this week' : 'What to prepare'}</h2>
            {!kitchen && <input type="search" aria-label="Search items" placeholder="Search items" value={search} onChange={event => setSearch(event.target.value)} />}
          </div>
          <div className="prep-body">
          {week ? <div className="prep-scroll"><table className="prep-table prep-week">
            <thead><tr><th scope="col">Item</th>
              {days.map(day => <th scope="col" key={day.toDateString()} data-selected={day.toDateString() === key}>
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
              {days.map(day => <td className="prep-number" key={day.toDateString()} data-selected={day.toDateString() === key}>{plannedQuantity(item, day)}</td>)}
              <td className="prep-number prep-total">{days.reduce((sum, day) => sum + plannedQuantity(item, day), 0)}</td>
            </tr>)}</tbody>
          </table></div> : <table className="prep-table">
            <thead><tr><th scope="col">Item</th>
              {!kitchen && <><th scope="col">Recommended</th><th scope="col" className="prep-confidence">Confidence</th><th scope="col" className="prep-drivers">Top drivers</th></>}
              <th scope="col">{kitchen ? 'Prep quantity' : 'Your quantity'}</th>
              {!kitchen && <th scope="col">Details</th>}
            </tr></thead>
            <tbody>{items.map(item => {
              const quantity = plan.quantities[item.name] ?? String(recommended(item, now));
              const isAdjusted = quantity !== '' && Number(quantity) !== recommended(item, now);
              return <Fragment key={item.name}>
                <tr className={kitchen ? undefined : 'prep-row'} onClick={kitchen ? undefined : event => { if (!(event.target as HTMLElement).closest('input, button, a')) navigate('/home/' + slugOf(item.name)); }}>
                  <th scope="row">{kitchen ? item.name : <Link className="prep-item-link" to={'/home/' + slugOf(item.name)}>{item.name}</Link>}<small>{item.unit}{isAdjusted && !kitchen && <span className="prep-adjusted"> · Adjusted</span>}</small></th>
                  {!kitchen && <>
                    <td className="prep-number">{recommended(item, now)}</td>
                    <td className="prep-confidence">
                      <span className="prep-meter" data-level={confidenceLevel[item.confidence]} aria-hidden="true"><i /><i /><i /></span>
                      {item.confidence}
                    </td>
                    <td className="prep-drivers"><span className="prep-driver">{driversText(item)}</span></td>
                  </>}
                  <td>{kitchen || plan.confirmed ? <strong>{quantity || '—'}</strong> :
                    <input className="prep-quantity" type="text" inputMode="numeric" aria-label={item.name + ' quantity'}
                      value={quantity} data-adjusted={isAdjusted}
                      onChange={event => {
                        const value = event.target.value;
                        if (/^\d*$/.test(value) && Number.isSafeInteger(Number(value))) {
                          updatePlan({ ...plan, quantities: { ...plan.quantities, [item.name]: value } });
                        }
                      }} />}
                  </td>
                  {!kitchen && <td><button className="prep-why" aria-label={'Why this quantity for ' + item.name + '?'} aria-expanded={expanded === item.name}
                    onClick={() => setExpanded(expanded === item.name ? '' : item.name)}>
                    Why?<span className="prep-chevron" aria-hidden="true" />
                  </button></td>}
                </tr>
                {!kitchen && <tr className="prep-detail" data-open={expanded === item.name}>
                  <td colSpan={6}><div className="prep-detail-body" inert={expanded !== item.name}><div><p><strong>{item.confidence} confidence.</strong> {item.reason}</p></div></div></td>
                </tr>}
              </Fragment>;
            })}</tbody>
          </table>}
          {items.length === 0 && <p role="status">No items match “{search}”. Clear the search to see all {sampleItems.length} items.</p>}
          {!valid && !week && <p role="status">Enter a whole number for each quantity to confirm the plan.</p>}
          </div>
          <div className="prep-foot">
            <p className="plan-note"><time dateTime={now.toISOString()}>{timeLabel}</time> · {closesIn}</p>
            <button className="plan-secondary prep-expand glow-pastel" {...glowPointer} aria-expanded={full} onClick={toggleFull}>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {full ? 'Collapse' : 'Expand'}
            </button>
          </div>
        </section>
        </div>
      </main>
      <ChatAssistant />
    </div>
  );
}
