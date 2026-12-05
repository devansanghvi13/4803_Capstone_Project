import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { usePlans } from '../../helpers/home/PlanContext';
import { breakdown, emptyPlan, likelyRange, recommended, whyText } from '../../helpers/home/planData';
import type { Item } from '../../helpers/home/planData';
import '../../css/item.css';

const reasons = ['Large pickup order', 'Weather changed', 'Event changed', 'Ran out last time', 'Staffing', 'Something else'];
const signed = (value: number) => (value < 0 ? '\u2212' : '+') + Math.abs(value);

// One item's number for one day: the recommendation, how it was reached, and the owner's own quantity. A change
// needs a reason before it saves. The item page and the Daily plan's detail pane both use this, so the rules
// live in one place. Give it a `key` of the item and day so it starts fresh when either changes.
export default function ItemPanel({ item, day, headingId = 'item-title', showTitle = false, footer }: { item: Item; day: Date; headingId?: string; showTitle?: boolean; footer?: ReactNode }) {
  const { plans, setPlan, settings } = usePlans();
  const key = day.toDateString();
  const plan = plans[key] ?? emptyPlan;
  const rec = recommended(item, day, settings);
  const saved = plan.overrides?.[item.name];
  const initialQty = plan.quantities[item.name] ?? String(rec);
  const [quantity, setQuantity] = useState(initialQty);
  const [reason, setReason] = useState(saved?.reason ?? '');
  const [note, setNote] = useState(saved?.note ?? '');
  const [status, setStatus] = useState('');

  const weekday = day.toLocaleDateString(undefined, { weekday: 'long' });
  const { baseline, rows } = breakdown(item, day, settings);
  const [low, high] = likelyRange(item, day, settings);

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
    <section className="item-card item-primary" aria-labelledby={headingId}>
          {showTitle && <h2 id={headingId} className="item-title item-panel-title">{item.name}</h2>}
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
                  <button className="btn btn--primary btn--sm" disabled={!canSave}>Save override</button>
                </div>
              </div>
            )}

            {!showOverrideFields && status && <p className="item-hint" role="status">{status}</p>}
          </form>
      {footer}
    </section>
  );
}
