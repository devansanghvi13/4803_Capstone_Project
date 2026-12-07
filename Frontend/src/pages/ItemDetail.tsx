import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Arrow from '../components/shared/Arrow';
import ChatAssistant from '../components/workspace/ChatAssistant';
import ItemPanel from '../components/home/ItemPanel';
import WorkspaceLoading from '../components/workspace/WorkspaceLoading';
import WorkspaceNav from '../components/workspace/WorkspaceNav';
import { loadHomeTheme } from '../helpers/settings/background';
import { dateKey, fromKey } from '../helpers/calendar/holidays';
import { usePlans } from '../helpers/home/PlanContext';
import { confidenceLevel, confidenceOn, history, itemFromSlug, similarDays, whyText } from '../helpers/home/planData';
import { useSession } from '../helpers/login/SessionContext';
import type { Item } from '../helpers/home/planData';
import { useStoreProfile } from '../helpers/settings/storeProfile';
import '../css/home.css';
import '../css/item.css';

type HistoryTab = 'chart' | 'table' | 'similar';

function Shell({ children }: { children: ReactNode }) {
  const [theme] = useState(loadHomeTheme);
  return (
    <div className={theme === 'dark' ? 'plan-page item-detail-page workspace-dark' : 'plan-page item-detail-page'}>
      <WorkspaceNav />
      <main className="plan-main item-main">{children}</main>
      <ChatAssistant />
    </div>
  );
}

export default function ItemDetail() {
  const slug = useParams().item;
  // Items come from the forecast, so wait for it when this page is opened directly (e.g. on a refresh)
  const { homeData } = useSession();
  const [ready, setReady] = useState(() => Boolean(homeData.getLoadedData()));
  useEffect(() => {
    if (ready) return;
    let active = true;
    homeData.load().catch(() => undefined).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [homeData, ready]);

  if (!ready) return <Shell><WorkspaceLoading /></Shell>;
  const item = itemFromSlug(slug);
  if (!item) {
    return (
      <Shell>
        <header className="plan-toolbar">
          <div className="plan-heading"><h1>We couldn’t find that item</h1></div>
          <Link className="btn btn--soft btn--sm" to="/home"><Arrow className="plan-arrow-back" />Daily plan</Link>
        </header>
        <section className="item-card item-empty">
          <p className="item-sub">Choose an item from the Daily plan to see how its number was worked out.</p>
        </section>
      </Shell>
    );
  }
  return <ItemPage item={item} />;
}

function ItemPage({ item }: { item: Item }) {
  const { settings } = usePlans();
  const [searchParams] = useSearchParams();
  const [today] = useState(() => {
    const requested = searchParams.get('day');
    return requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? fromKey(requested) : new Date();
  });
  const backUrl = `/home?day=${dateKey(today)}`;
  const [hover, setHover] = useState<number | null>(null);
  const [historyTab, setHistoryTab] = useState<HistoryTab>('chart');
  const business = useStoreProfile().name.trim();
  useEffect(() => { document.title = `${item.name} · ${business || 'Stocksavvy'}`; }, [item.name, business]);

  const weekday = today.toLocaleDateString(undefined, { weekday: 'long' });
  const dateLabel = today.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const past = history(item, today);
  const similar = similarDays(item, past);
  const soldOutDays = past.filter(day => day.soldOut).length;
  const top = Math.max(10, Math.ceil(Math.max(...past.flatMap(day => [day.made, day.sold])) / 10) * 10);
  const ticks = [top, top / 2, 0];
  const shortDate = (day: Date) => day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  return (
    <Shell>
      <header className="plan-toolbar">
        <div className="plan-heading">
          <h1 id="item-title">{item.name}</h1>
          <span className="plan-date-label">{dateLabel}</span>
        </div>
        <div className="plan-nav">
          <span className="item-confidence" title={whyText(item, settings)}>
            <span className="prep-meter" data-level={confidenceLevel[confidenceOn(item, today)]} aria-hidden="true"><i /><i /><i /></span>
            {confidenceOn(item, today)} confidence
          </span>
          <Link className="btn btn--soft btn--sm" to={backUrl}><Arrow className="plan-arrow-back" />Daily plan</Link>
        </div>
      </header>
      <div className="item-grid">
        <ItemPanel item={item} day={today} />

        <section className="item-card item-history" aria-labelledby="chart">
          <div className="item-history-head">
            <div>
              <h2 id="chart">Last 8 {weekday}s</h2>
              <p className="item-sub">Sold out before close on {soldOutDays} of 8 days.</p>
            </div>
            <div className="plan-view item-history-tabs" role="tablist" aria-label="History view">
              <button type="button" role="tab" aria-selected={historyTab === 'chart'} aria-pressed={historyTab === 'chart'} onClick={() => setHistoryTab('chart')}>Chart</button>
              <button type="button" role="tab" aria-selected={historyTab === 'table'} aria-pressed={historyTab === 'table'} onClick={() => setHistoryTab('table')}>Table</button>
              <button type="button" role="tab" aria-selected={historyTab === 'similar'} aria-pressed={historyTab === 'similar'} onClick={() => setHistoryTab('similar')}>Similar</button>
            </div>
          </div>

          {historyTab === 'chart' && (
            <div className="item-chart-wrap">
              <div className="item-chart">
                <div className="item-axis" aria-hidden="true">{ticks.map((tick, index) => <span key={tick} style={{ top: `${index * 50}%` }}>{tick}</span>)}</div>
                <div className="item-plot">
                  <div className="item-lines" aria-hidden="true">{ticks.map((tick, index) => <i key={tick} style={{ top: `${index * 50}%` }} />)}</div>
                  <div className="item-groups">
                    {past.map((day, index) => <div key={index} className="item-group" tabIndex={0} data-hover={hover === index}
                      aria-label={`${shortDate(day.date)}: forecast ${day.made}, sold ${day.sold}${day.soldOut ? ', sold out before close' : ''}`}
                      onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(index)} onBlur={() => setHover(null)}>
                      <div className="item-bars">
                        <i className="item-forecast" style={{ height: `${(day.made / top) * 100}%` }} />
                        <i className="item-actual" style={{ height: `${(day.sold / top) * 100}%` }} />
                        {day.soldOut && <svg className="item-flag" style={{ bottom: `calc(${(day.sold / top) * 100}% + 4px)` }} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 21V4m0 1h11l-2.5 4L18 13H7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      </div>
                      <span className="item-when">{shortDate(day.date)}</span>
                    </div>)}
                  </div>
                  {hover !== null && <div className="item-tip" role="status" style={hover < 4 ? { left: `calc(${((hover + 1) / 8) * 100}% + 4px)` } : { right: `calc(${((8 - hover) / 8) * 100}% + 4px)` }}>
                    <span>{past[hover].date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                    <p><i className="item-forecast" /><strong>{past[hover].made}</strong> forecast</p>
                    <p><i className="item-actual" /><strong>{past[hover].sold}</strong> sold</p>
                    {past[hover].soldOut && <p className="item-out">Sold out before close</p>}
                  </div>}
                </div>
              </div>
              <ul className="item-legend">
                <li><i className="item-forecast" />Forecast</li>
                <li><i className="item-actual" />Actual sold</li>
                <li><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 21V4m0 1h11l-2.5 4L18 13H7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Sold out before close</li>
              </ul>
            </div>
          )}

          {historyTab === 'table' && (
            <div className="item-table">
              <table>
                <thead><tr><th scope="col">{weekday}</th><th scope="col">Forecast</th><th scope="col">Sold</th><th scope="col">Sold out</th></tr></thead>
                <tbody>{past.map((day, index) => <tr key={index}><th scope="row">{shortDate(day.date)}</th><td>{day.made}</td><td>{day.sold}</td><td>{day.soldOut ? 'Yes' : 'No'}</td></tr>)}</tbody>
              </table>
            </div>
          )}

          {historyTab === 'similar' && (
            <ul className="item-past">
              {similar.map(day => <li key={day.date.toDateString()}>
                <strong>{shortDate(day.date)}</strong>
                <span>{day.label}</span>
                <span className="item-made">Made {day.made} · Sold {day.sold}</span>
              </li>)}
            </ul>
          )}
        </section>
      </div>
    </Shell>
  );
}
