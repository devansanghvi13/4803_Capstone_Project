import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Arrow from '../components/Arrow';
import ChatAssistant from '../components/ChatAssistant';
import PlanSidebar from '../components/PlanSidebar';
import { loadHomeTheme } from '../helpers/background';
import { glowPointer } from '../helpers/glowPointer';
import { dateKey, fromKey } from '../helpers/holidays';
import { usePlans } from '../helpers/PlanContext';
import { breakdown, confidenceLevel, emptyPlan, history, itemFromSlug, likelyRange, recommended, similarDays, whyText } from '../helpers/planData';
import type { Item } from '../helpers/planData';
import { useStoreProfile } from '../helpers/storeProfile';
import '../css/home.css';
import '../css/item.css';

const reasons = ['Large pickup order', 'Weather changed', 'Event changed', 'Ran out last time', 'Staffing', 'Something else'];
const signed = (value: number) => (value < 0 ? '−' : '+') + Math.abs(value);

type HistoryTab = 'chart' | 'table' | 'similar';

function Shell({ children }: { children: ReactNode }) {
  const [theme] = useState(loadHomeTheme);
  return (
    <div className={theme === 'dark' ? 'plan-page item-detail-page workspace-dark' : 'plan-page item-detail-page'}>
      <PlanSidebar />
      <main className="plan-main item-main">{children}</main>
      <ChatAssistant />
    </div>
  );
}

export default function ItemDetail() {
  const item = itemFromSlug(useParams().item);
  if (!item) {
    return (
      <Shell>
        <section className="item-card item-empty">
          <Link className="plan-secondary item-back" to="/home"><Arrow className="plan-arrow-back" />Daily plan</Link>
          <h1 className="item-title">We couldn’t find that item</h1>
          <p className="item-sub">Choose an item from the Daily plan to see how its number was worked out.</p>
        </section>
      </Shell>
    );
  }
  return <ItemPage item={item} />;
}

function ItemPage({ item }: { item: Item }) {
  const { plans, setPlan, settings } = usePlans();
  const [searchParams] = useSearchParams();
  const [today] = useState(() => {
    const requested = searchParams.get('day');
    return requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? fromKey(requested) : new Date();
  });
  const backUrl = `/home?day=${dateKey(today)}`;
  const key = today.toDateString();
  const plan = plans[key] ?? emptyPlan;
  const rec = recommended(item, today, settings);
  const saved = plan.overrides?.[item.name];
  const initialQty = plan.quantities[item.name] ?? String(rec);
  const [quantity, setQuantity] = useState(initialQty);
  const [reason, setReason] = useState(saved?.reason ?? '');
  const [note, setNote] = useState(saved?.note ?? '');
  const [status, setStatus] = useState('');
  const [hover, setHover] = useState<number | null>(null);
  const [historyTab, setHistoryTab] = useState<HistoryTab>('chart');
  const business = useStoreProfile().name.trim();
  useEffect(() => { document.title = `${item.name} · ${business || 'Stocksavvy'}`; }, [item.name, business]);

  const weekday = today.toLocaleDateString(undefined, { weekday: 'long' });
  const dateLabel = today.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const { baseline, rows } = breakdown(item, today, settings);
  const [low, high] = likelyRange(item, today, settings);
  const past = history(item, today);
  const similar = similarDays(item, past);
  const soldOutDays = past.filter(day => day.soldOut).length;
  const top = Math.max(10, Math.ceil(Math.max(...past.flatMap(day => [day.made, day.sold])) / 10) * 10);
  const ticks = [top, top / 2, 0];
  const shortDate = (day: Date) => day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const valid = /^\d+$/.test(quantity) && Number.isSafeInteger(Number(quantity));
  const changed = valid && Number(quantity) !== rec;
  const dirty = quantity !== initialQty || reason !== (saved?.reason ?? '') || note.trim() !== (saved?.note ?? '');
  const showOverrideFields = changed || dirty || Boolean(saved);
  const canSave = valid && !plan.confirmed && (!changed || reason !== '');

  function stepQuantity(delta: number) {
    const base = valid ? Number(quantity) : rec;
    setQuantity(String(Math.max(0, base + delta)));
    setStatus('');
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    const overrides = { ...plan.overrides };
    if (changed) overrides[item.name] = { reason, note: note.trim() };
    else delete overrides[item.name];
    setPlan(key, { ...plan, quantities: { ...plan.quantities, [item.name]: quantity }, overrides });
    setStatus(changed ? `Saved. Your quantity is ${quantity}, ${Number(quantity) > rec ? 'up' : 'down'} from ${rec}.` : 'Saved. Your quantity matches the recommendation.');
  }

  return (
    <Shell>
      <div className="item-grid">
        <section className="item-card item-primary" aria-labelledby="item-title">
          <div className="item-topbar">
            <Link className="plan-secondary item-back" to={backUrl}><Arrow className="plan-arrow-back" />Daily plan</Link>
            <span className="item-confidence" title={whyText(item, settings)}>
              <span className="prep-meter" data-level={confidenceLevel[item.confidence]} aria-hidden="true"><i /><i /><i /></span>
              {item.confidence} confidence
            </span>
          </div>

          <div className="item-title-row">
            <h1 id="item-title" className="item-title">{item.name}</h1>
            <span className="item-date-label">{dateLabel}</span>
          </div>

          <div className="item-hero-row">
            <div>
              <span className="item-label">Recommended</span>
              <strong className="item-hero">{rec}</strong>
            </div>
            <div className="item-hero-meta">
              <span className="item-range">Likely range {low}–{high} {item.unit}</span>
              <p className="item-why">{whyText(item, settings)}</p>
            </div>
          </div>

          <div className="item-section">
            <h2 id="how">How we got to {rec}</h2>
            <ul className="item-steps" aria-labelledby="how">
              <li>
                <span>Baseline: average of last 4 {weekday}s</span>
                <span className="item-track" aria-hidden="true"><i className="item-bar" style={{ width: '100%' }} /></span>
                <strong>{baseline}</strong>
              </li>
              {rows.map(row => <li key={row.label}>
                <span>{row.label}</span>
                <span className="item-track" aria-hidden="true"><i className="item-bar" data-down={row.delta < 0} style={{ width: `${Math.max(6, (Math.abs(row.delta) / baseline) * 100)}%` }} /></span>
                <strong>{signed(row.delta)}</strong>
              </li>)}
              {rows.length === 0 && <li className="item-none">No event or weather changes today.</li>}
            </ul>
          </div>

          <form className="item-section item-form" aria-labelledby="adjust" onSubmit={save}>
            <div className="item-qty-row">
              <div>
                <h2 id="adjust">Your quantity</h2>
                <span className="item-sub">
                  {changed ? `Adjusted from ${rec}` : 'Matches recommendation'}
                </span>
              </div>
              <div className="item-stepper">
                <button type="button" className="plan-secondary" aria-label="Decrease quantity" disabled={plan.confirmed} onClick={() => stepQuantity(-1)}>−</button>
                <input aria-label="Your quantity" value={quantity} inputMode="numeric" disabled={plan.confirmed} aria-invalid={!valid}
                  onChange={event => { setQuantity(event.target.value); setStatus(''); }} />
                <button type="button" className="plan-secondary" aria-label="Increase quantity" disabled={plan.confirmed} onClick={() => stepQuantity(1)}>+</button>
              </div>
            </div>

            {showOverrideFields && (
              <div className="item-override-fields">
                {changed && (
                  <>
                    <label>Reason
                      <select value={reason} disabled={plan.confirmed} onChange={event => { setReason(event.target.value); setStatus(''); }}>
                        <option value="">Choose a reason</option>
                        {reasons.map(text => <option key={text}>{text}</option>)}
                      </select>
                    </label>
                    <label>Note <span className="item-opt">(optional)</span>
                      <input value={note} disabled={plan.confirmed} placeholder="e.g. office party ordered 12" onChange={event => { setNote(event.target.value); setStatus(''); }} />
                    </label>
                  </>
                )}
                <div className="item-form-foot">
                  <p className="item-hint" role="status">
                    {plan.confirmed ? 'This plan is confirmed. Edit on the Daily plan to change quantities.'
                      : !valid ? 'Enter a whole number.'
                      : changed && !reason ? 'Choose a reason to save this change.'
                      : status}
                  </p>
                  <button className="button button-small button-glow" {...glowPointer} disabled={!canSave}>Save override</button>
                </div>
              </div>
            )}

            {!showOverrideFields && status && <p className="item-hint" role="status">{status}</p>}
          </form>
        </section>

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
