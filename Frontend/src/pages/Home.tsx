import { Fragment, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Arrow from '../components/Arrow';
import ChatAssistant from '../components/ChatAssistant';
import ItemPanel from '../components/ItemPanel';
import PageBand from '../components/PageBand';
import WorkspaceNav from '../components/WorkspaceNav';
import { loadHomeTheme } from '../helpers/background';
import { dateKey } from '../helpers/holidays';
import { usePlans } from '../helpers/PlanContext';
import { breakdown, factors, confidenceLevel, emptyPlan, planSummary, latestWeekStart, mondayOf, recommended, sampleItems, slugOf, weekDays, whyText } from '../helpers/planData';
import type { Item } from '../helpers/planData';
import { openStatus, useStoreProfile } from '../helpers/storeProfile';
import '../css/home.css';

export default function Home() {
  const [theme] = useState(loadHomeTheme);
  const [showAiIntro, setShowAiIntro] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const { plans, settings } = usePlans();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState('');
  const [selectedName, setSelectedName] = useState('');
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
  // The answer above the table: what the plan adds up to against a usual day, and what accounts for it.
  const weekdayName = targetDay.toLocaleDateString(undefined, { weekday: 'long' });
  const { rows: itemRows, usualTotal, planTotal, pct: planPct, drivers } = planSummary(sampleItems, targetDay, settings, item => plannedQuantity(item, targetDay));
  const headline = Math.abs(planPct) < 3
    ? <>A <em>usual {weekdayName}</em>: prep your normal amounts.</>
    : <>Prep <em>{Math.abs(planPct)}% {planPct > 0 ? 'more' : 'less'}</em> than a usual {weekdayName}.</>;
  const maxRec = Math.max(...itemRows.map(row => row.total), 1);
  const biggestLift = itemRows.reduce((best, row) => (row.total - row.baseline > best.change ? { name: row.item.name, change: row.total - row.baseline } : best), { name: '', change: 0 }).name;
  const selected = sampleItems.find(item => item.name === selectedName) ?? sampleItems.find(item => item.name === biggestLift) ?? sampleItems[0];
  const activeFactors = factors.filter(factor => !('quiet' in factor)).map(factor => ({ label: factor.label, text: factor.title, title: factor.detail }));
  const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
  const valid = Object.values(plan.quantities).every(value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)));

  // Keep the chosen row in view when the table scrolls. Only the table moves, never the page.
  useEffect(() => {
    const row = document.querySelector<HTMLElement>('.prep-row[data-selected="true"]');
    const box = row?.closest<HTMLElement>('.prep-body');
    if (!row || !box || box.scrollHeight <= box.clientHeight) return;
    const rowBox = row.getBoundingClientRect(), view = box.getBoundingClientRect();
    if (rowBox.top < view.top) box.scrollTop -= view.top - rowBox.top;
    else if (rowBox.bottom > view.bottom) box.scrollTop += rowBox.bottom - view.bottom;
  }, [selected.name]);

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
      <WorkspaceNav />

      <main className="plan-main">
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

        {!week && <PageBand id="answer-heading" live={closesIn.startsWith('Closes in')}
          eyebrow={<><time dateTime={now.toISOString()}>{timeLabel}</time> · {closesIn}</>}
          headline={headline} detail={drivers} chips={activeFactors}
          figures={[
            { label: 'Units to prep', value: planTotal },
            { label: `vs usual ${weekdayName}`, value: signed(planTotal - Math.round(usualTotal)), gold: planTotal > usualTotal },
          ]} />}

        <div className="plan-grid" data-week={week}>
        <section aria-labelledby="prep-heading" className="prep-sheet" data-daily={!week}>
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
              <th scope="col">Recommended<span className="prep-th-note">change vs usual</span></th><th scope="col" className="prep-confidence">Confidence</th>
              <th scope="col">Details</th>
            </tr></thead>
            <tbody>{items.map(item => {
              const rec = recommended(item, targetDay, settings);
              const quantity = plan.quantities[item.name] ?? String(rec);
              const isAdjusted = quantity !== '' && Number(quantity) !== rec;
              const change = rec - breakdown(item, targetDay, settings).baseline;
              const isTop = item.name === biggestLift;
              return <Fragment key={item.name}>
                <tr className="prep-row" data-top={isTop} data-selected={item.name === selected.name} onClick={event => { if (!(event.target as HTMLElement).closest('input, button, a')) setSelectedName(item.name); }}>
                  <th scope="row"><button type="button" className="prep-item-link" aria-pressed={item.name === selected.name} onClick={() => setSelectedName(item.name)}>{item.name}</button><small>{item.unit}{isAdjusted && <span className="prep-adjusted"> · Adjusted</span>}{isTop && <span className="prep-tag">Biggest lift</span>}</small></th>
                  <td className="prep-number">
                    {rec}<span className="prep-delta" data-sign={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}>{change === 0 ? 'usual' : signed(change)}</span>
                    <span className="prep-bar" aria-hidden="true"><i style={{ width: `${(rec / maxRec) * 100}%` }} /></span>
                  </td>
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
          {week && <div className="prep-foot">
            <p className="plan-note"><time dateTime={now.toISOString()}>{timeLabel}</time> · {closesIn}</p>
          </div>}
        </section>
        {!week && <aside className="plan-detail" aria-label="Selected item">
          <ItemPanel key={selected.name + key} item={selected} day={targetDay} headingId="detail-title"
            footer={<Link className="plan-detail-more" to={`/home/${slugOf(selected.name)}?day=${dayParam}`}>Full history and details<Arrow /></Link>} />
        </aside>}
        </div>
      </main>
      <ChatAssistant />
    </div>
  );
}
