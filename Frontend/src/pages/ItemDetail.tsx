import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import Arrow from '../components/Arrow';
import ChatAssistant from '../components/ChatAssistant';
import PlanSidebar from '../components/PlanSidebar';
import { glowPointer } from '../helpers/glowPointer';
import { usePlans } from '../helpers/PlanContext';
import { breakdown, confidenceLevel, emptyPlan, history, itemFromSlug, likelyRange, recommended, similarDays } from '../helpers/planData';
import type { Item } from '../helpers/planData';
import '../css/home.css';
import '../css/item.css';

const reasons = ['Large pickup order', 'Weather changed', 'Event changed', 'Ran out last time', 'Staffing', 'Something else'];
const signed = (value: number) => (value < 0 ? '−' : '+') + Math.abs(value);

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="plan-page">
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
        <Link className="plan-secondary item-back glow-pastel" {...glowPointer} to="/home"><Arrow className="plan-arrow-back" />Back to Daily plan</Link>
        <h1 className="item-title">We couldn’t find that item</h1>
        <p className="item-date">Choose an item from the Daily plan to see how its number was worked out.</p>
      </Shell>
    );
  }
  return <ItemPage item={item} />;
}

function ItemPage({ item }: { item: Item }) {
  const { plans, setPlan } = usePlans();
  const [today] = useState(() => new Date());
  const key = today.toDateString();
  const plan = plans[key] ?? emptyPlan;
  const rec = recommended(item, today);
  const saved = plan.overrides?.[item.name];
  const [quantity, setQuantity] = useState(plan.quantities[item.name] ?? String(rec));
  const [reason, setReason] = useState(saved?.reason ?? '');
  const [note, setNote] = useState(saved?.note ?? '');
  const [status, setStatus] = useState('');
  const [hover, setHover] = useState<number | null>(null);

  const weekday = today.toLocaleDateString(undefined, { weekday: 'long' });
  const { baseline, rows, total } = breakdown(item, today);
  const [low, high] = likelyRange(item, today);
  const past = history(item, today);
  const similar = similarDays(item, past);
  const soldOutDays = past.filter(day => day.soldOut).length;
  const top = Math.max(10, Math.ceil(Math.max(...past.flatMap(day => [day.made, day.sold])) / 10) * 10);
  const ticks = [top, top / 2, 0];
  const shortDate = (day: Date) => day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const valid = /^\d+$/.test(quantity) && Number.isSafeInteger(Number(quantity));
  const changed = valid && Number(quantity) !== rec;
  const canSave = valid && !plan.confirmed && (!changed || reason !== '');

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
      <Link className="plan-secondary item-back glow-pastel" {...glowPointer} to="/home"><Arrow className="plan-arrow-back" />Back to Daily plan</Link>

      <header className="item-head">
        <div>
          <h1 className="item-title">{item.name}</h1>
          <p className="item-date">{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} <span className="item-tag">Sample data</span></p>
        </div>
        <section className="item-card item-rec" aria-label="Recommendation">
          <div>
            <span className="item-label">Recommended</span>
            <strong className="item-hero">{rec}</strong>
            <span className="item-sub">Likely range {low}–{high} {item.unit}</span>
          </div>
          <div>
            <span className="item-label">Confidence</span>
            <span className="item-confidence"><span className="prep-meter" data-level={confidenceLevel[item.confidence]} aria-hidden="true"><i /><i /><i /></span>{item.confidence}</span>
          </div>
        </section>
      </header>

      <div className="item-grid">
        <div className="item-col">
        <section className="item-card" aria-labelledby="how">
          <h2 id="how">How we got to {total}</h2>
          <ul className="item-steps">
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
          <p className="item-total"><span>Recommended</span><strong>{total}</strong></p>
          <p className="item-why">{item.reason}</p>
        </section>

        <section className="item-card" aria-labelledby="similar">
          <h2 id="similar">Similar past days</h2>
          <ul className="item-past">
            {similar.map(day => <li key={day.date.toDateString()}>
              <strong>{shortDate(day.date)}</strong>
              <span>{day.label}</span>
              <span className="item-made">Made {day.made} · Sold {day.sold}</span>
            </li>)}
          </ul>
        </section>
        </div>

        <div className="item-col">
        <section className="item-card" aria-labelledby="chart">
          <h2 id="chart">Forecast vs. actual: last 8 {weekday}s</h2>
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
          <p className="item-sub">Sold out before close on {soldOutDays} of 8 days.</p>
          <details className="item-table">
            <summary>View as table</summary>
            <table>
              <thead><tr><th scope="col">{weekday}</th><th scope="col">Forecast</th><th scope="col">Sold</th><th scope="col">Sold out</th></tr></thead>
              <tbody>{past.map((day, index) => <tr key={index}><th scope="row">{shortDate(day.date)}</th><td>{day.made}</td><td>{day.sold}</td><td>{day.soldOut ? 'Yes' : 'No'}</td></tr>)}</tbody>
            </table>
          </details>
        </section>

        <form className="item-card item-form" aria-labelledby="adjust" onSubmit={save}>
          <h2 id="adjust">Adjust this number</h2>
          <label>Your quantity
            <input value={quantity} inputMode="numeric" disabled={plan.confirmed} aria-invalid={!valid}
              onChange={event => { setQuantity(event.target.value); setStatus(''); }} />
          </label>
          <label>Reason
            <select value={reason} disabled={plan.confirmed} onChange={event => { setReason(event.target.value); setStatus(''); }}>
              <option value="">Choose a reason</option>
              {reasons.map(text => <option key={text}>{text}</option>)}
            </select>
          </label>
          <label className="item-wide">Note (optional)
            <textarea value={note} disabled={plan.confirmed} placeholder="For example, office party ordered 12 for pickup" onChange={event => { setNote(event.target.value); setStatus(''); }} />
          </label>
          <p className="item-hint item-wide" role="status">
            {plan.confirmed ? 'This plan is confirmed. Choose Edit plan on the Daily plan to change quantities.'
              : !valid ? 'Enter a whole number.'
              : changed && !reason ? 'Choose a reason to log this change.'
              : status}
          </p>
          <p className="item-fine">Overrides will be logged and visible to your team.</p>
          <button className="button button-small button-glow" {...glowPointer} disabled={!canSave}>Save override</button>
        </form>
        </div>
      </div>
    </Shell>
  );
}
